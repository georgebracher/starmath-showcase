/* Client error beacon: uncaught JS errors self-report here so faults on real
   devices surface WITHOUT a tester writing feedback (the feedback box catches
   perceived wrongness; this catches silent breakage). Anonymous: error text,
   source location, app state, UA. Deduped per day by message hash so a render
   loop can't flood the bucket. Read with the SM_REPORT_TOKEN gate. */
import { json, badOrigin, rateLimit, tokenFail, tokenOk, readJson } from "./_util.js";

async function hash(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequestPost(context) {
  try {
    if (badOrigin(context.request)) return json({ error: "forbidden" }, 403);
    if (!context.env.SMDATA) return json({ error: "offline" }, 503);
    const limited = await rateLimit(context, "err", 30, 1500);
    if (limited) return limited;
    const body = await readJson(context.request, 16384);   /* bounded read, audit 2026-07-31 */
    if (body === null) return json({ error: "too big" }, 413);
    const msg = String(body.msg == null ? "" : body.msg).replace(/[\x00-\x08\x0b-\x1f]/g, "").slice(0, 500).trim();
    if (!msg) return json({ error: "empty" }, 400);
    const src = String(body.src == null ? "" : body.src).slice(0, 200);
    const state = String(body.state == null ? "" : body.state).replace(/[\x00-\x08\x0b-\x1f]/g, "").slice(0, 4000);
    const day = new Date().toISOString().slice(0, 10);
    /* one object per distinct error per day: repeats bump a counter instead of
       writing new objects (a crash loop must not become an R2 flood) */
    const key = "starmath-errors/" + day + "/" + (await hash(msg + "|" + src)) + ".json";
    let rec = { msg, src, state, ua: (context.request.headers.get("user-agent") || "").slice(0, 200), first: new Date().toISOString(), count: 0 };
    const prev = await context.env.SMDATA.get(key);
    if (prev) { try { rec = await prev.json(); } catch (e) {} }
    rec.count = (rec.count || 0) + 1;
    rec.last = new Date().toISOString();
    if (state && (!rec.state || rec.state.length < state.length)) rec.state = state;
    await context.env.SMDATA.put(key, JSON.stringify(rec));
    return json({ ok: true });
  } catch (e) { return json({ error: "bad request" }, 400); }
}

export async function onRequestGet(context) {
  const gate = context.env.SM_REPORT_TOKEN;
  if (!gate) return json({ error: "report disabled" }, 503);
  const url = new URL(context.request.url);
  if (!(await tokenOk(url.searchParams.get("report") || "", gate))) return tokenFail(context);
  if (!context.env.SMDATA) return json({ error: "no store" }, 503);
  const days = Math.min(+(url.searchParams.get("days") || 7), 30);
  const out = [];
  let cursor, files = 0;
  do {
    const list = await context.env.SMDATA.list({ prefix: "starmath-errors/", cursor, limit: 500 });
    for (const obj of list.objects) {
      const day = obj.key.split("/")[1];
      if ((Date.now() - new Date(day).getTime()) / 86400000 > days) continue;
      if (++files > 400) break;
      const rec = await (await context.env.SMDATA.get(obj.key)).json().catch(() => null);
      if (rec) out.push({ day, ...rec });
    }
    cursor = list.truncated ? list.cursor : null;
  } while (cursor && files <= 400);
  out.sort((a, b) => (b.last || "").localeCompare(a.last || ""));
  return json({ days, count: out.length, errors: out });
}
