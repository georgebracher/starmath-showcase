/* Alpha feedback collector. Testers POST a note; it lands in the PRIVATE
   starmath-data bucket under starmath-feedback/. The owner reads it with the
   token-gated GET report (token = SM_REPORT_TOKEN env secret, never in source;
   npm run setup prints it once, keep it in a password manager). */
import { json, badOrigin, rateLimit, tokenFail, tokenOk, nextTicketId, readJson } from "./_util.js";

/* find one feedback note (key + record) by its ticket number. Scans the
   starmath-feedback/ prefix; volume is low so a scan is fine. */
async function findTicket(env, id) {
  let cursor;
  do {
    const list = await env.SMDATA.list({ prefix: "starmath-feedback/", cursor, limit: 500 });
    for (const obj of list.objects) {
      const rec = await (await env.SMDATA.get(obj.key)).json().catch(function () { return null; });
      if (rec && rec.id === id) return { key: obj.key, rec };
    }
    cursor = list.truncated ? list.cursor : null;
  } while (cursor);
  return null;
}

export async function onRequestPost(context) {
  try {
    if (badOrigin(context.request)) return json({ error: "forbidden" }, 403);
    /* fail CLOSED: without the bucket the note would be silently dropped —
       tell the tester the truth instead of pretending it was saved */
    if (!context.env.SMDATA) return json({ error: "feedback is offline right now, please try again later" }, 503);
    /* bounded STREAM read (audit 2026-07-31): parse used to run unmetered before
       any size gate. Cap covers the base64 voice note (~1.4M chars) + text/state. */
    const body = await readJson(context.request, 1600000);
    if (body === null) return json({ error: "too big" }, 413);
    /* ADMIN TRIAGE (token-gated): mark a ticket resolved + record the SOLVE + tag
       it with a category, so we track what's cleared, how, and can spot commonality.
       POST {report:<tok>, id, status?, solve?, category?}. Lives on the tester POST
       endpoint but is gated by the report token; it never hits the tester rate limit
       and never writes a new note. */
    if (body && body.report != null) {
      if (!(await tokenOk(body.report, context.env.SM_REPORT_TOKEN))) return tokenFail(context);
      /* one-shot migration: notes from before ticket numbering (2026-07-08) have no
         id, so triage can't address them. backfill:true assigns each one the next
         number. Idempotent — numbered notes are untouched. */
      if (body.backfill === true) {
        const assigned = [];
        let cursor;
        do {
          const list = await context.env.SMDATA.list({ prefix: "starmath-feedback/", cursor, limit: 500 });
          for (const obj of list.objects) {
            const rec = await (await context.env.SMDATA.get(obj.key)).json().catch(function () { return null; });
            if (rec && !rec.id) {
              rec.id = await nextTicketId(context.env);
              if (!rec.status) rec.status = "open";
              if (!rec.disposition) rec.disposition = "new";
              await context.env.SMDATA.put(obj.key, JSON.stringify(rec));
              assigned.push({ id: rec.id, text: (rec.text || "").slice(0, 60) });
            }
          }
          cursor = list.truncated ? list.cursor : null;
        } while (cursor);
        return json({ ok: true, assigned });
      }
      const tid = +body.id;
      if (!tid) return json({ error: "need a ticket id" }, 400);
      const hit = await findTicket(context.env, tid);
      if (!hit) return json({ error: "no such ticket" }, 404);
      const rec = hit.rec;
      /* DISPOSITION = the triage decision, so the queue reads at a glance:
         new (untriaged) -> planned | parked | declined | shipped. Setting it keeps
         status in sync (shipped/declined are done, the rest are still open) so the
         two never drift; an explicit status below can still override. */
      if (typeof body.disposition === "string") {
        const disp = body.disposition.toLowerCase().trim();
        if (["new", "planned", "parked", "declined", "shipped"].indexOf(disp) >= 0) {
          rec.disposition = disp;
          rec.status = (disp === "shipped" || disp === "declined") ? "resolved" : "open";
        }
      }
      if (typeof body.status === "string") rec.status = body.status === "resolved" ? "resolved" : "open";
      if (typeof body.solve === "string") rec.solve = body.solve.slice(0, 2000);
      if (typeof body.category === "string") rec.category = body.category.replace(/[\x00-\x1f]/g, "").slice(0, 60).trim().toLowerCase();
      rec.resolvedAt = rec.status === "resolved" ? (rec.resolvedAt || new Date().toISOString()) : "";
      await context.env.SMDATA.put(hit.key, JSON.stringify(rec));
      return json({ ok: true, ticket: rec });
    }
    const limited = await rateLimit(context, "fb", 10, 500);
    if (limited) return limited;
    const text = String(body.text == null ? "" : body.text).slice(0, 4000).trim();
    const contact = String(body.contact == null ? "" : body.contact).replace(/[\x00-\x1f]/g, "").slice(0, 120);
    /* the app-state snapshot the client attaches (dial date, zodiac mode, last
       Q&A, errors) — pure debugging context, no chart data by construction */
    const state = String(body.state == null ? "" : body.state).replace(/[\x00-\x08\x0b-\x1f]/g, "").slice(0, 4000);
    const day = new Date().toISOString().slice(0, 10);
    const stamp = Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    /* optional voice note (base64, no data: prefix): many users would rather talk
       than type (2026-07-08), so let them record. Stored as
       its own R2 object; the text record only references it. */
    let voice = "";
    const audio = typeof body.audio === "string" ? body.audio : "";
    if (audio && audio.length < 1400000) {           /* ~1MB decoded cap */
      try {
        const bytes = Uint8Array.from(atob(audio), function (c) { return c.charCodeAt(0); });
        voice = "starmath-feedback-voice/" + day + "/" + stamp + ".webm";
        await context.env.SMDATA.put(voice, bytes, { httpMetadata: { contentType: "audio/webm" } });
      } catch (e) { voice = ""; }
    }
    if (!text && !voice) return json({ error: "empty" }, 400);   /* audio-only is fine */
    /* sequential TICKET number so the owner can reference a note ("ticket 42") and I
       can pull its app-state snapshot. Allocation is ATOMIC when the SeedCounter DO
       is bound (audit 2026-07-09); the R2 fallback can at worst duplicate a NUMBER,
       never overwrite a note. */
    const id = await nextTicketId(context.env);
    const key = "starmath-feedback/" + day + "/" + stamp + ".json";
    const rec = { id, status: "open", disposition: "new", text, contact, state, voice, ua: (context.request.headers.get("user-agent") || "").slice(0, 200), t: new Date().toISOString() };
    await context.env.SMDATA.put(key, JSON.stringify(rec));
    return json({ ok: true, id });
  } catch (e) { return json({ error: "bad request" }, 400); }
}

export async function onRequestGet(context) {
  const gate = context.env.SM_REPORT_TOKEN;
  if (!gate) return json({ error: "report disabled" }, 503);   /* no secret = no report, never open */
  const url = new URL(context.request.url);
  if (!(await tokenOk(url.searchParams.get("report") || "", gate))) return tokenFail(context);
  if (!context.env.SMDATA) return json({ error: "no store" }, 503);
  /* fetch a single voice note to play it: ?report=<tok>&voice=<key> */
  const voiceKey = url.searchParams.get("voice");
  if (voiceKey) {
    if (!/^starmath-feedback-voice\//.test(voiceKey)) return json({ error: "bad key" }, 400);
    const obj = await context.env.SMDATA.get(voiceKey);
    if (!obj) return json({ error: "not found" }, 404);
    /* same private-response headers as json() — tester voice notes are PII
       (audit 2026-07-10): never cached, never sniffed, token never leaks via referer */
    return new Response(obj.body, { headers: {
      "content-type": "audio/webm",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "cache-control": "no-store",
    } });
  }
  /* pull ONE note by its ticket number, with its full app-state snapshot:
     ?report=<tok>&ticket=42  — how to pair "ticket 42" to what the app
     was showing when the tester hit send. */
  const ticket = url.searchParams.get("ticket");
  if (ticket) {
    const hit = await findTicket(context.env, +ticket);
    return hit ? json({ feedback: hit.rec }) : json({ error: "no such ticket" }, 404);
  }
  const out = [];
  let cursor;
  do {
    const list = await context.env.SMDATA.list({ prefix: "starmath-feedback/", cursor, limit: 500 });
    for (const obj of list.objects) {
      const rec = await (await context.env.SMDATA.get(obj.key)).json().catch(function () { return null; });
      if (rec) out.push(rec);
      if (out.length >= 500) break;
    }
    cursor = list.truncated ? list.cursor : null;
  } while (cursor && out.length < 500);
  out.sort(function (a, b) { return (b.t || "").localeCompare(a.t || ""); });
  /* commonality at a glance: how many open vs resolved, and how the tagged ones
     cluster by category. Lets the owner spot a recurring theme fast. */
  const stats = { open: 0, resolved: 0, byCategory: {}, byDisposition: {} };
  for (const r of out) {
    if (r.status === "resolved") stats.resolved++; else stats.open++;
    if (r.category) stats.byCategory[r.category] = (stats.byCategory[r.category] || 0) + 1;
    const d = r.disposition || "new";   /* pre-disposition tickets read as untriaged */
    stats.byDisposition[d] = (stats.byDisposition[d] || 0) + 1;
  }
  return json({ count: out.length, stats, feedback: out });
}
