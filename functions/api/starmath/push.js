/* Daily-push subscriptions — DARK BUILD (2026-07-07). Stores ONLY the browser's
   anonymous push subscription (endpoint + crypto keys) in the private bucket
   under starmath-push/. No chart data, no identity: the sender uses these to
   fire an empty daily tickle and the device writes its own message. */
import { json, badOrigin, rateLimit, readJson } from "./_util.js";

async function keyFor(endpoint) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return "starmath-push/" + [...new Uint8Array(buf)].slice(0, 12)
    .map((b) => b.toString(16).padStart(2, "0")).join("") + ".json";
}

export async function onRequestPost(context) {
  try {
    if (badOrigin(context.request)) return json({ error: "forbidden" }, 403);
    if (!context.env.SMDATA) return json({ error: "push store offline" }, 503);
    const limited = await rateLimit(context, "push", 20, 1000);
    if (limited) return limited;
    const body = await readJson(context.request, 8192);   /* bounded read, audit 2026-07-31 */
    if (body === null) return json({ error: "too big" }, 413);
    const sub = body && body.sub;
    if (!sub || typeof sub.endpoint !== "string" || !/^https:\/\//.test(sub.endpoint) ||
        sub.endpoint.length > 1024 || !sub.keys || typeof sub.keys.p256dh !== "string" ||
        typeof sub.keys.auth !== "string") {
      return json({ error: "bad subscription" }, 400);
    }
    /* only REAL browser push services (audit 2026-07-10): without this, the store
       was a durable queue of arbitrary HTTPS endpoints our Worker would then POST
       at hourly — a slow-drip SSRF/beacon primitive. These hosts cover every
       browser that can install the app. */
    let host = "";
    try { host = new URL(sub.endpoint).hostname; } catch (e) { return json({ error: "bad subscription" }, 400); }
    const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|.+\.push\.apple\.com|web\.push\.apple\.com|.+\.notify\.windows\.com|.+\.push\.samsungosp\.com)$/;
    if (!PUSH_HOSTS.test(host)) return json({ error: "bad subscription" }, 400);
    /* the device's IANA zone: the sender delivers at ~8am LOCAL. Validate by
       actually asking Intl — a garbage zone falls back to empty (sender then
       assumes the Colombo default). Coarse city-level info only. */
    let tz = "";
    if (typeof body.tz === "string" && body.tz.length <= 60 && /^[A-Za-z0-9_+\/-]+$/.test(body.tz)) {
      try { new Intl.DateTimeFormat("en-US", { timeZone: body.tz }); tz = body.tz; } catch (e) {}
    }
    const rec = {
      endpoint: sub.endpoint,
      keys: { p256dh: String(sub.keys.p256dh).slice(0, 200), auth: String(sub.keys.auth).slice(0, 100) },
      tz,
      t: new Date().toISOString()
    };
    /* the app re-registers on every open (tz revalidation for travellers); carry
       lastSent over or the catch-up window could double-send the same morning
       (audit 2026-07-10) */
    const key = await keyFor(sub.endpoint);
    try {
      const prev = await context.env.SMDATA.get(key);
      if (prev) { const p = await prev.json(); if (p && p.lastSent) rec.lastSent = p.lastSent; }
    } catch (e) {}
    await context.env.SMDATA.put(key, JSON.stringify(rec));
    return json({ ok: true });
  } catch (e) { return json({ error: "bad request" }, 400); }
}

export async function onRequestDelete(context) {
  try {
    if (badOrigin(context.request)) return json({ error: "forbidden" }, 403);
    if (!context.env.SMDATA) return json({ error: "push store offline" }, 503);
    /* every delete is a billable R2 op even when the key doesn't exist — this was
       the one unthrottled write path (cost review 2026-07-11). A real user turns
       notifications off maybe once a day; 20 is generous. */
    const limited = await rateLimit(context, "pushdel", 20, 500);
    if (limited) return limited;
    const body = await readJson(context.request, 8192);   /* bounded read, audit 2026-07-31 */
    if (body === null) return json({ error: "too big" }, 413);
    if (!body || typeof body.endpoint !== "string") return json({ error: "bad request" }, 400);
    await context.env.SMDATA.delete(await keyFor(body.endpoint));
    return json({ ok: true });
  } catch (e) { return json({ error: "bad request" }, 400); }
}
