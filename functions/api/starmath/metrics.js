/* Star Math anonymous usage counts. No IDs, no cookies, no IPs, no free text:
   a whitelist of event names, batched from the client, appended to R2.
   GET ?report=<token> aggregates recent days (token = SM_METRICS_TOKEN env
   secret; npm run setup prints it once). */
import { json, badOrigin, rateLimit, tokenFail, tokenOk, readJson } from "./_util.js";

const OK_EVENT = /^[a-z0-9_:-]{2,40}$/;

export async function onRequestPost(context) {
  try {
    if (badOrigin(context.request)) return json({ error: "forbidden" }, 403);
    if (!context.env.SMDATA) return json({ error: "metrics offline" }, 503);   /* fail closed, honestly */
    const limited = await rateLimit(context, "mx", 120, 3000);
    if (limited) return limited;
    const body = await readJson(context.request, 16384);   /* bounded read, audit 2026-07-31 */
    if (body === null) return json({ error: "too big" }, 413);
    const events = (Array.isArray(body.events) ? body.events : []).slice(0, 50)
      .filter(function (e) { return e && typeof e.t === "string" && OK_EVENT.test(e.t); })
      .map(function (e) { return { t: e.t, n: Math.min(Math.max(1, e.n | 0), 500) }; });
    if (!events.length) return json({ ok: true });
    const day = new Date().toISOString().slice(0, 10);
    const key = "starmath-metrics/" + day + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + ".json";
    await context.env.SMDATA.put(key, JSON.stringify(events));
    return json({ ok: true });
  } catch (e) { return json({ error: "bad request" }, 400); }
}

export async function onRequestGet(context) {
  const gate = context.env.SM_METRICS_TOKEN;
  if (!gate) return json({ error: "report disabled" }, 503);   /* no secret = no report, never open */
  const url = new URL(context.request.url);
  if (!(await tokenOk(url.searchParams.get("report") || "", gate))) return tokenFail(context);
  if (!context.env.SMDATA) return json({ error: "no store" }, 503);
  const days = Math.min(+(url.searchParams.get("days") || 7), 30);
  const counts = {}, byDay = {};
  let cursor, files = 0;
  do {
    const list = await context.env.SMDATA.list({ prefix: "starmath-metrics/", cursor, limit: 500 });
    for (const obj of list.objects) {
      const day = obj.key.split("/")[1];
      if ((Date.now() - new Date(day).getTime()) / 86400000 > days) continue;
      if (++files > 800) break;
      const evs = await (await context.env.SMDATA.get(obj.key)).json().catch(function () { return []; });
      for (const e of evs) {
        counts[e.t] = (counts[e.t] || 0) + e.n;
        byDay[day] = byDay[day] || {};
        byDay[day][e.t] = (byDay[day][e.t] || 0) + e.n;
      }
    }
    cursor = list.truncated ? list.cursor : null;
  } while (cursor && files <= 800);
  return json({ days, files, totals: counts, by_day: byDay });
}
