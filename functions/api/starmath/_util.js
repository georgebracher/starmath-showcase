/* Shared plumbing for the Star Math Pages Functions. One copy of the origin
   check, JSON responder and the R2-backed rate limiter — the origin regex used
   to live in three files and drift (the www. fix had to touch all of them). */

export function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: {
      "content-type": "application/json",
      "x-content-type-options": "nosniff",
      /* no-referrer so a report URL's ?report=<token> can't leak via the Referer
         header when the owner navigates away; no-store so a token-bearing response
         is never cached. */
      "referrer-policy": "no-referrer",
      "cache-control": "no-store",
    },
  });
}

/* Only block a header that is PRESENT and cross-origin. Some mobile browsers
   omit both Origin and Referer on same-origin POSTs; those must be allowed
   (the durable rate limiter bounds any bare abuse). "Same origin" means the
   address this request was served on, so the check needs no config: the custom
   domain, <project>.pages.dev and every preview deploy each match themselves. */
export function badOrigin(request) {
  const src = request.headers.get("origin") || request.headers.get("referer") || "";
  if (!src) return false;
  try { return new URL(src).origin !== new URL(request.url).origin; }
  catch (e) { return true; }
}

/* Durable rate limit backed by R2 (survives isolate recycling, unlike an
   in-memory counter). IP is hashed, never stored raw. Read-then-write races
   can let a concurrent burst through, but a sustained loop still trips fast. */
export async function hashIp(ip) {
  /* IPv6 users get a whole /64 (often more) to themselves: hashing the full
     address hands one attacker unlimited fresh rate-limit buckets by address
     rotation, while carrier-NAT crowds already share one IPv4 bucket. Truncate
     v6 to its /64 prefix so rotation inside one allocation stays ONE bucket
     (audit 2026-07-31). IPv4 unchanged. */
  let key = String(ip || "").toLowerCase();
  if (key.indexOf(":") !== -1 && key.indexOf(".") === -1) {
    const parts = key.split("::");
    const head = parts[0] ? parts[0].split(":") : [];
    if (head.length >= 4) key = head.slice(0, 4).join(":");
    else {
      const tail = parts[1] ? parts[1].split(":") : [];
      const mid = new Array(Math.max(0, 8 - head.length - tail.length)).fill("0");
      key = head.concat(mid, tail).slice(0, 4).join(":");
    }
  }
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("sm:" + key));
  return [...new Uint8Array(buf)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* Bounded body read (audit 2026-07-31): a STREAMED body with no Content-Length
   sails past header-only size gates (+null = 0), reaching json() unmetered.
   Reads the actual bytes with a hard cap. Returns null when over the cap;
   throws on bad JSON so callers' existing catch → 400 behaviour is unchanged. */
export async function readJson(request, maxBytes) {
  const len = +request.headers.get("content-length") || 0;
  if (len > maxBytes) return null;
  const reader = request.body && request.body.getReader ? request.body.getReader() : null;
  if (!reader) {
    const text = await request.text();
    if (text.length > maxBytes) return null;
    return JSON.parse(text);
  }
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) { try { reader.cancel(); } catch (e) {} return null; }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { buf.set(c, off); off += c.byteLength; }
  return JSON.parse(new TextDecoder().decode(buf));
}
/* ATOMIC counter path (audit 2026-07-09): the SeedCounter Durable Object (hosted by
   the starmath-push-sender Worker, bound here as SMCOUNT by the wrangler.toml tools/site.mjs generates)
   serialises every request, closing the read-then-write race the R2 counters carry.
   Returns null when the binding is absent or errors — callers then FALL BACK to the
   R2 path, so a misconfigured binding degrades to the old behaviour, never breaks. */
async function doCounter(env, op, key, limit) {
  if (!env.SMCOUNT) return null;
  try {
    const stub = env.SMCOUNT.get(env.SMCOUNT.idFromName("v1"));
    const r = await stub.fetch("https://counter/" + op, { method: "POST", body: JSON.stringify({ key, limit }) });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) { return null; }
}
async function bump(env, key, limit) {
  const d = await doCounter(env, "bump", key, limit);
  if (d) return d.ok;                                  /* atomic verdict */
  let cur = 0;
  try { const o = await env.SMDATA.get(key); if (o) cur = +(await o.text()) || 0; } catch (e) {}
  if (cur >= limit) return false;
  /* FAIL CLOSED (audit 2026-07-09): a counter write that throws must deny, not
     become an unlimited pass — these counters are the spend control. */
  try { await env.SMDATA.put(key, String(cur + 1)); } catch (e) { return false; }
  return true;
}
async function ipKey(context, name) {
  const day = new Date().toISOString().slice(0, 10);
  const ip = context.request.headers.get("CF-Connecting-IP") || "unknown";
  return "starmath-rl/" + day + "/" + name + "-ip-" + (await hashIp(ip));
}
/* Give back one per-IP count (audit 2026-07-09): a user whose ask FAILED (upstream
   error, empty answer, global cap) got nothing, so their Starseed comes back.
   Read-decrement-write, same race tolerance as bump — a race mis-refunds by 1 at
   worst, and only against this IP's own counter. */
export async function refundIp(context, name) {
  const key = await ipKey(context, name);
  if (await doCounter(context.env, "refund", key)) return;   /* atomic path */
  try {
    const o = await context.env.SMDATA.get(key);
    const cur = o ? (+(await o.text()) || 0) : 0;
    if (cur > 0) await context.env.SMDATA.put(key, String(cur - 1));
  } catch (e) {}
}

/* Atomic ticket-number allocation (audit 2026-07-09): the R2 read-increment could
   hand two concurrent feedback posts the same number. DO path is strictly serial;
   the R2 fallback keeps the documented low-volume behaviour when unbound. */
export async function nextTicketId(env) {
  /* R2 value rides along as the FLOOR (so the DO continues the existing sequence
     instead of restarting at 1) and gets the new id written back (so the fallback
     stays in step if the binding ever vanishes). */
  let r2 = 0;
  try { const s = await env.SMDATA.get("starmath-feedback-seq"); if (s) r2 = +(await s.text()) || 0; } catch (e) {}
  if (env.SMCOUNT) {
    try {
      const stub = env.SMCOUNT.get(env.SMCOUNT.idFromName("v1"));
      const r = await stub.fetch("https://counter/next", { method: "POST", body: JSON.stringify({ key: "starmath-feedback-seq", floor: r2 }) });
      if (r.ok) {
        const d = await r.json();
        if (d && d.id) {
          try { await env.SMDATA.put("starmath-feedback-seq", String(d.id)); } catch (e) {}
          return d.id;
        }
      }
    } catch (e) {}
  }
  const id = r2 + 1;
  try { await env.SMDATA.put("starmath-feedback-seq", String(id)); } catch (e) {}
  return id;
}

/* Constant-time token check (audit 2026-07-09): compare SHA-256 digests instead of
   the raw strings, so the comparison cost never depends on how much of the guess
   matches. Belt-and-braces on top of the tokenFail throttle. */
export async function tokenOk(given, expected) {
  if (typeof given !== "string" || typeof expected !== "string" || !expected) return false;
  const h = async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("tk:" + s)));
  const a = await h(given), b = await h(expected);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
/* Daily per-IP + global caps under one namespace. Returns null when allowed,
   or a ready-to-send 429 Response when tripped. */
export async function rateLimit(context, name, perIp, global) {
  const day = new Date().toISOString().slice(0, 10);
  const base = "starmath-rl/" + day + "/" + name + "-";
  if (!(await bump(context.env, await ipKey(context, name), perIp)))
    return json({ error: "daily limit reached, come back tomorrow" }, 429);
  if (!(await bump(context.env, base + "GLOBAL", global))) {
    await refundIp(context, name);   /* a GLOBAL trip is not the user's fault; don't burn their seed */
    return json({ error: "busy right now, try later" }, 429);
  }
  return null;
}

/* Wrong-token response for the report/admin gates (audit 2026-07-09): these were an
   unthrottled guess oracle for the token that reads tester PII. Failed attempts share
   ONE counter across all gated endpoints (30/IP/day, 500 global) then 429; correct
   tokens are never throttled (the owner's own reads). */
export async function tokenFail(context) {
  return (await rateLimit(context, "tokfail", 30, 500)) || json({ error: "forbidden" }, 403);
}

/* How many calls this IP has left today, for the Starseeds meter. Reads the same
   counter rateLimit() bumps; never writes, so surfacing the number can't itself
   cost a decode. Call AFTER rateLimit so the just-spent one is already counted. */
export async function usageLeft(context, name, perIp) {
  const key = await ipKey(context, name);
  const d = await doCounter(context.env, "peek", key);   /* read the ATOMIC counter when bound */
  let cur = d ? (d.cur || 0) : 0;
  if (!d) {
    try { const o = await context.env.SMDATA.get(key); if (o) cur = +(await o.text()) || 0; } catch (e) {}
  }
  return Math.max(0, perIp - cur);
}
