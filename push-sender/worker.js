/* Star Math push sender — LIVE (opt-in surfaced 2026-07-08). Runs on an HOURLY
   cron (0 * * * *; each run tickles the timezones whose local clock reads 8am), reads
   the anonymous subscriptions from R2 and fires an EMPTY tickle push at each
   (no payload, so no message encryption and nothing personal in transit — the
   device composes its own notification from its on-device chart). Dead
   endpoints (404/410) are pruned. VAPID auth only. */

const SUB_PREFIX = "starmath-push/";
/* deliver when the SUBSCRIBER's clock reads this hour (their morning, not ours).
   The cron fires hourly; each run only tickles the slice of the world where the
   local hour just hit DELIVER_HOUR. DST comes free: Intl evaluates per-day. */
const DELIVER_HOUR = 8;
const CATCHUP_HOURS = 3;             /* deliver in the 8:00-10:59 local window so a
                                        MISSED exact-8am cron tick still lands (once/day) */
const DEFAULT_TZ = "Asia/Colombo";   /* pre-tz subscriptions + garbage zones */

function localHour(tz) {
  try {
    return +new Intl.DateTimeFormat("en-US", { timeZone: tz || DEFAULT_TZ, hour: "numeric", hour12: false })
      .format(new Date()) % 24;
  } catch (e) {
    return +new Intl.DateTimeFormat("en-US", { timeZone: DEFAULT_TZ, hour: "numeric", hour12: false })
      .format(new Date()) % 24;
  }
}
/* local calendar date (YYYY-MM-DD) in the subscriber's tz, for once-a-day dedup */
function localDate(tz) {
  try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz || DEFAULT_TZ }).format(new Date()); }
  catch (e) { return new Intl.DateTimeFormat("en-CA", { timeZone: DEFAULT_TZ }).format(new Date()); }
}

function b64u(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64uText(s) { return b64u(new TextEncoder().encode(s)); }

async function importPrivate(pkcs8b64) {
  const der = Uint8Array.from(atob(pkcs8b64), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
}

/* VAPID JWT (ES256) for one push-service origin */
async function vapidJwt(key, aud, contact) {
  const head = b64uText(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const claims = b64uText(JSON.stringify({
    aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "mailto:" + contact
  }));
  const unsigned = head + "." + claims;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(unsigned));
  return unsigned + "." + b64u(sig);   /* WebCrypto ECDSA is already raw r||s */
}

async function tickle(key, pubB64u, sub, contact) {
  const aud = new URL(sub.endpoint).origin;
  const jwt = await vapidJwt(key, aud, contact);
  return fetch(sub.endpoint, {
    method: "POST",
    headers: {
      Authorization: "vapid t=" + jwt + ", k=" + pubB64u,
      TTL: "86400",
      Urgency: "normal"
    },
    /* a hanging push endpoint must not stall the whole hourly sweep (audit 2026-07-10) */
    signal: AbortSignal.timeout(10000)
  });
}

/* ---- ops email: one short email to the owner when new feedback or new errors
   landed since the last look. Rides the same hourly cron as the push tickles.
   Sent through Cloudflare's send_email binding (NOTIFY) to the owner's verified
   Email Routing address, which is free on every plan. Off unless NOTIFY,
   NOTIFY_TO and NOTIFY_FROM are all set (tools/site.mjs wires them from config.env).
   Cursor = the seen key-set for a 2-day window, kept in R2; it only advances when
   the send SUCCEEDS (or there was nothing to say), so a failed send retries next
   hour instead of losing the email. */
const CURSOR = "starmath-ops/notify-cursor.json";
const MAX_ITEMS = 20;

function errText(e) { return String((e && e.message) || e || "").slice(0, 200); }

function rawMime(from, to, subject, text) {
  return ["From: Star Math <" + from + ">", "To: " + to, "Subject: " + subject,
    "Message-ID: <" + crypto.randomUUID() + "@" + from.split("@")[1] + ">",
    "Date: " + new Date().toUTCString(), "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: 8bit", "", text].join("\r\n");
}
/* the binding takes a plain object today; older runtimes only take a raw MIME
   EmailMessage, so fall back to that if the first form is refused */
async function sendEmail(env, subject, text) {
  try {
    await env.NOTIFY.send({ to: env.NOTIFY_TO, from: env.NOTIFY_FROM, subject, text });
  } catch (first) {
    let EmailMessage;
    try { ({ EmailMessage } = await import("cloudflare:email")); } catch (e) { throw first; }
    await env.NOTIFY.send(new EmailMessage(env.NOTIFY_FROM, env.NOTIFY_TO, rawMime(env.NOTIFY_FROM, env.NOTIFY_TO, subject, text)));
  }
}

async function opsNudge(env) {
  if (!env.NOTIFY || !env.NOTIFY_TO || !env.NOTIFY_FROM) return;
  const day = new Date().toISOString().slice(0, 10);
  const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const current = [];
  for (const p of ["starmath-feedback/", "starmath-errors/"]) {
    for (const d of [yest, day]) {
      const list = await env.SMDATA.list({ prefix: p + d + "/", limit: 500 });
      current.push(...list.objects.map((o) => o.key));
    }
  }
  let seen = [];
  const prev = await env.SMDATA.get(CURSOR);
  if (prev) { try { seen = (await prev.json()).seen || []; } catch (e) {} }
  const seenSet = new Set(seen);
  const fresh = current.filter((k) => !seenSet.has(k));
  if (fresh.length) {
    const items = [];
    for (const k of fresh.slice(0, MAX_ITEMS)) {
      try {
        const rec = await (await env.SMDATA.get(k)).json();
        if (k.includes("feedback")) {
          items.push("FEEDBACK #" + (rec.id || "?") + "\n" +
            (rec.text ? rec.text.slice(0, 1500) : "(no text)") +
            (rec.voice ? "\n[voice note attached: play it from the feedback report]" : "") +
            (rec.contact ? "\nReply to: " + rec.contact : ""));
        } else {
          items.push("ERROR" + (rec.count > 1 ? " (x" + rec.count + ")" : "") + "\n" + (rec.msg || "").slice(0, 300));
        }
      } catch (e) {}
    }
    const nFb = fresh.filter((k) => k.includes("feedback")).length;
    const nEr = fresh.length - nFb;
    const subject = "Star Math: " +
      [nFb ? nFb + " new feedback" : "", nEr ? nEr + " new error" + (nEr > 1 ? "s" : "") : ""].filter(Boolean).join(", ");
    const site = String(env.SITE_URL || "").replace(/\/+$/, "");
    const text = items.join("\n\n") +
      (fresh.length > MAX_ITEMS ? "\n\n...and " + (fresh.length - MAX_ITEMS) + " more." : "") +
      (site ? "\n\nEverything, with the app snapshot for each note:\n" +
        site + "/api/starmath/feedback?report=YOUR-REPORT-TOKEN\n" +
        site + "/api/starmath/errors?report=YOUR-REPORT-TOKEN" : "");
    try { await sendEmail(env, subject, text); }
    catch (e) { console.log("ops email failed, will retry next hour: " + errText(e)); return; }
  }
  await env.SMDATA.put(CURSOR, JSON.stringify({ seen: current, t: new Date().toISOString() }));
}

export default {
  async scheduled(event, env, ctx) {
    if (!env.SMDATA) { console.log("push sender: no store, doing nothing"); return; }
    if (!env.VAPID_PRIVATE || !env.VAPID_PUBLIC) {
      console.log("push sender: no VAPID secrets, skipping tickles");   /* fail closed */
      try { await opsNudge(env); } catch (e) { console.log("ops email failed: " + errText(e)); }
      return;
    }
    const key = await importPrivate(env.VAPID_PRIVATE);
    let cursor, sent = 0, pruned = 0, failed = 0, offHour = 0;
    do {
      const list = await env.SMDATA.list({ prefix: SUB_PREFIX, cursor, limit: 500 });
      for (const obj of list.objects) {
        try {
          const sub = await (await env.SMDATA.get(obj.key)).json();
          const lh = localHour(sub.tz), ld = localDate(sub.tz);
          /* only in the subscriber's morning window, and only once per local day */
          if (lh < DELIVER_HOUR || lh >= DELIVER_HOUR + CATCHUP_HOURS) { offHour++; continue; }
          if (sub.lastSent === ld) { offHour++; continue; }   /* already got today's */
          const r = await tickle(key, env.VAPID_PUBLIC, sub, env.CONTACT_EMAIL || env.NOTIFY_TO || "admin@example.com");
          if (r.status === 404 || r.status === 410) { await env.SMDATA.delete(obj.key); pruned++; }
          else if (r.ok || r.status === 201) {
            sub.lastSent = ld;                                /* record so a catch-up tick won't double-send */
            await env.SMDATA.put(obj.key, JSON.stringify(sub));
            sent++;
          } else failed++;
        } catch (e) { failed++; }
      }
      cursor = list.truncated ? list.cursor : null;
    } while (cursor);
    console.log("push sender: sent=" + sent + " offHour=" + offHour + " pruned=" + pruned + " failed=" + failed);
    /* email last + isolated: a mail hiccup must never break the tickles */
    try { await opsNudge(env); } catch (e) { console.log("ops email failed: " + errText(e)); }
  },

  /* no public surface: the worker only wakes on its cron */
  async fetch() { return new Response("ok", { status: 200 }); }
};

/* ---- SeedCounter: ATOMIC counters for the Pages Functions (audit 2026-07-09).
   R2's read-then-write counters race under concurrency, which weakened the Starseed
   caps and let feedback ticket numbers duplicate. A Durable Object serialises all
   its requests, so one instance (idFromName "v1") = strict atomic counting. The
   Pages project binds this class as SMCOUNT (tools/site.mjs generates its wrangler.toml); _util.js
   falls back to the R2 path whenever the binding is absent or errors, so a
   misconfigured binding degrades to the old behaviour instead of breaking. Rides in
   this Worker because Pages Functions cannot host DO classes, only bind to them. */
export class SeedCounter {
  constructor(ctx) { this.storage = ctx.storage; }
  async fetch(request) {
    let body = {};
    try { body = await request.json(); } catch (e) { return new Response("bad", { status: 400 }); }
    const op = new URL(request.url).pathname.slice(1);
    const key = String(body.key || ""); if (!key) return new Response("bad", { status: 400 });
    let cur = (await this.storage.get(key)) || 0;
    if (op === "bump") {
      const limit = +body.limit || 0;
      if (cur >= limit) return Response.json({ ok: false, cur });
      cur += 1; await this.storage.put(key, cur);
      await this.ensureSweep();
      return Response.json({ ok: true, cur });
    }
    if (op === "refund") { if (cur > 0) { cur -= 1; await this.storage.put(key, cur); } return Response.json({ ok: true, cur }); }
    /* "next" takes a FLOOR so a sequence migrating in from R2 continues where it
       left off instead of restarting at 1 (which would duplicate ticket numbers) */
    if (op === "next") { cur = Math.max(cur, +body.floor || 0) + 1; await this.storage.put(key, cur); return Response.json({ id: cur }); }
    if (op === "peek") return Response.json({ cur });
    return new Response("bad", { status: 400 });
  }
  /* daily-keyed rate-limit counters would pile up forever; a daily alarm sweeps any
     dated key that isn't today's or yesterday's. Undated keys (the ticket seq) stay. */
  async ensureSweep() {
    if (await this.storage.getAlarm()) return;
    await this.storage.setAlarm(Date.now() + 24 * 3600 * 1000);
  }
  async alarm() {
    const today = new Date().toISOString().slice(0, 10);
    const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const all = await this.storage.list();
    for (const k of all.keys()) {
      const m = k.match(/\d{4}-\d{2}-\d{2}/);
      if (m && m[0] !== today && m[0] !== yest) await this.storage.delete(k);
    }
    await this.storage.setAlarm(Date.now() + 24 * 3600 * 1000);
  }
}
