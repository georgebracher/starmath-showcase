/* Unit tests for the Cloudflare Pages Functions, run in plain Node (they're
   ES modules; Request/Response/crypto are Node globals). R2 is a Map-backed
   mock; the Anthropic upstream is a stubbed global fetch. Honest exit code.
   Run: npm run test:functions (also chained into npm test). */
import { readFileSync } from "node:fs";
import * as util from "../functions/api/starmath/_util.js";
import * as feedback from "../functions/api/starmath/feedback.js";
import * as metrics from "../functions/api/starmath/metrics.js";
import * as push from "../functions/api/starmath/push.js";
import * as chat from "../functions/api/starmath/chat.js";
import * as errors from "../functions/api/starmath/errors.js";
import sender from "../push-sender/worker.js";

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok });
  console.log((ok ? "PASS" : "FAIL") + "  " + name + (detail ? "  [" + detail + "]" : ""));
}

/* ---- mocks ---- */
function mockR2() {
  const store = new Map();
  return {
    store,
    async get(k) { return store.has(k) ? { text: async () => store.get(k), json: async () => JSON.parse(store.get(k)) } : null; },
    async put(k, v) { store.set(k, String(v)); },
    async delete(k) { store.delete(k); },
    async list({ prefix }) {
      const objects = [...store.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key }));
      return { objects, truncated: false };
    }
  };
}
function req(method, { origin, ip, body, url } = {}) {
  const headers = { "content-type": "application/json" };
  if (origin) headers.origin = origin;
  if (ip) headers["CF-Connecting-IP"] = ip;
  return new Request(url || "https://stars.example.com/api/starmath/x", {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body)
  });
}
const GOOD = "https://stars.example.com";
const SUB = { endpoint: "https://fcm.googleapis.com/fcm/send/abc123", keys: { p256dh: "BKey", auth: "authv" } };

async function main() {
  /* ---- _util.badOrigin ---- */
  check("util: absent origin allowed (mobile same-origin POSTs)", util.badOrigin(req("POST")) === false);
  /* same-origin = the host that served the request, so a custom domain, the
     <project>.pages.dev address and every preview all work with zero config */
  check("util: same-origin allowed on any host (custom domain, pages.dev, previews), Referer too",
    !util.badOrigin(req("POST", { origin: "https://stars.example.com" })) &&
    !util.badOrigin(req("POST", { origin: "https://my-proj.pages.dev", url: "https://my-proj.pages.dev/api/starmath/x" })) &&
    !util.badOrigin(req("POST", { origin: "https://abc123.my-proj.pages.dev", url: "https://abc123.my-proj.pages.dev/api/starmath/x" })) &&
    !util.badOrigin(new Request("https://stars.example.com/api/starmath/x", { method: "POST", headers: { referer: "https://stars.example.com/starmath/?q=1" } })));
  check("util: look-alikes, subdomains, http downgrade and junk origins blocked",
    util.badOrigin(req("POST", { origin: "https://stars.example.com.evil.com" })) === true &&
    util.badOrigin(req("POST", { origin: "https://evil.stars.example.com" })) === true &&
    util.badOrigin(req("POST", { origin: "http://stars.example.com" })) === true &&
    util.badOrigin(req("POST", { origin: "null" })) === true &&
    util.badOrigin(req("POST", { origin: "https://abc123.my-proj.pages.dev" })) === true);
  {
    const rd = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
    const idx = rd("web/index.html"), ho = rd("web/handover.js");
    /* the receiver must run after people.js (needs SMPeople.importAll) and import through it,
       never by writing sm_people raw: a handover payload is untrusted like a backup file */
    check("handover: loaded right after people.js, imports via SMPeople.importAll, never the push state",
      idx.indexOf('src="people.js"') > 0 && idx.indexOf('src="handover.js"') > idx.indexOf('src="people.js"') &&
      idx.indexOf('src="handover.js"') < idx.indexOf('src="glossary.js"') &&
      /importAll\(/.test(ho) && !/setItem\(["']sm_people/.test(ho) && !/"sm_push_on"/.test(ho) &&
      /history\.replaceState/.test(ho));
  }
  check("util: cross-origin blocked", util.badOrigin(req("POST", { origin: "https://evil.com" })) === true &&
    util.badOrigin(req("POST", { origin: "https://example.com" })) === true);
  {
    const r = util.json({ ok: true });
    check("util: JSON responses carry security headers (nosniff + no-referrer + no-store)",
      r.headers.get("x-content-type-options") === "nosniff" &&
      r.headers.get("referrer-policy") === "no-referrer" &&
      r.headers.get("cache-control") === "no-store");
  }
  /* ---- bounded body reads + IPv6 bucketing (audit 2026-07-31) ---- */
  {
    const streamed = (bytes) => new Request("https://stars.example.com/api/starmath/chat", {
      method: "POST", headers: { "content-type": "application/json", origin: GOOD, "CF-Connecting-IP": "9.9.9.9" },
      body: new ReadableStream({
        start(c) {
          const chunk = new Uint8Array(65536).fill(97);
          for (let sent = 0; sent < bytes; sent += chunk.length) c.enqueue(chunk);
          c.close();
        }
      }),
      duplex: "half"
    });
    check("util: readJson caps a STREAMED body with no Content-Length (header gate bypass closed)",
      (await util.readJson(streamed(262144), 131072)) === null);
    const small = new Request("https://x/", { method: "POST", headers: {}, body: JSON.stringify({ a: 1 }) });
    check("util: readJson still parses a normal body", (await util.readJson(small, 131072)).a === 1);
    const r413 = await chat.onRequestPost({ request: streamed(262144), env: { SMDATA: mockR2(), ANTHROPIC_API_KEY: "k" } });
    check("chat: oversized streamed body -> 413 before parse/charge/provider", r413.status === 413);
    const [h1, h2, h3, h4] = await Promise.all([
      util.hashIp("2001:db8:aa:bb:1:2:3:4"), util.hashIp("2001:db8:aa:bb:ffff::9"),
      util.hashIp("2001:db8:aa:cc::1"), util.hashIp("203.0.113.7")]);
    check("util: hashIp buckets IPv6 by /64 (rotation inside one allocation = one bucket)",
      h1 === h2 && h1 !== h3 && h3 !== h4);
  }

  /* ---- feedback ---- */
  {
    const r = await feedback.onRequestPost({ request: req("POST", { origin: GOOD, body: { text: "hi" } }), env: {} });
    check("feedback: no binding -> 503 (fail closed, no fake ok)", r.status === 503);
  }
  {
    const env = { SMDATA: mockR2() };
    const r403 = await feedback.onRequestPost({ request: req("POST", { origin: "https://evil.com", body: { text: "x" } }), env });
    const r400 = await feedback.onRequestPost({ request: req("POST", { origin: GOOD, body: { text: "   " } }), env });
    const rOK = await feedback.onRequestPost({ request: req("POST", { origin: GOOD, ip: "1.2.3.4", body: { text: "broken thing", contact: "ann-marie@example.com" } }), env });
    const rec = [...env.SMDATA.store.entries()].filter(([k]) => k.startsWith("starmath-feedback/"))[0];
    const stored = rec ? JSON.parse(rec[1]) : {};
    check("feedback: 403 cross-origin / 400 empty / 200 happy", r403.status === 403 && r400.status === 400 && rOK.status === 200);
    check("feedback: record keeps text + hyphenated contact intact", stored.text === "broken thing" && stored.contact === "ann-marie@example.com" && !!stored.t);
    const rSt = await feedback.onRequestPost({ request: req("POST", { origin: GOOD, ip: "5.5.5.5", body: { text: "with state", state: JSON.stringify({ dial: "x".repeat(5000) }) } }), env });
    const stRec = [...env.SMDATA.store.entries()].filter(([k, v]) => v.includes("with state"))[0];
    const stored2 = stRec ? JSON.parse(stRec[1]) : {};
    check("feedback: app-state snapshot stored + clamped to 4000", rSt.status === 200 && typeof stored2.state === "string" && stored2.state.length === 4000);
    // voice note: audio-only feedback stores a separate webm object + references it
    const vAudio = Buffer.from("fake-webm-bytes-for-test").toString("base64");
    const rV = await feedback.onRequestPost({ request: req("POST", { origin: GOOD, ip: "6.6.6.6", body: { audio: vAudio } }), env });
    const vRec = [...env.SMDATA.store.entries()].filter(([k, v]) => k.endsWith(".json") && v.includes("starmath-feedback-voice"))[0];
    const vObj = vRec ? JSON.parse(vRec[1]) : {};
    const audioStored = [...env.SMDATA.store.keys()].some((k) => k.startsWith("starmath-feedback-voice/"));
    check("feedback: audio-only note stored + webm object written + referenced", rV.status === 200 && !!vObj.voice && audioStored);
    const rEmpty = await feedback.onRequestPost({ request: req("POST", { origin: GOOD, ip: "6.6.6.7", body: {} }), env });
    check("feedback: no text AND no audio -> 400", rEmpty.status === 400);
    const vGet = await feedback.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/feedback?report=tok&voice=" + encodeURIComponent(vObj.voice) }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } });
    const vBad = await feedback.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/feedback?report=tok&voice=evil/path.webm" }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } });
    check("feedback: voice fetch serves webm (token-gated, path-guarded)", vGet.status === 200 && vGet.headers.get("content-type") === "audio/webm" && vBad.status === 400);
    /* per-IP cap = 10/day: 9 more should pass, the 11th trips */
    let last;
    for (let i = 0; i < 10; i++) last = await feedback.onRequestPost({ request: req("POST", { origin: GOOD, ip: "1.2.3.4", body: { text: "n" + i } }), env });
    check("feedback: per-IP daily cap trips 429", last.status === 429);
    const g503 = await feedback.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/feedback?report=x" }), env: { SMDATA: env.SMDATA } });
    const g403 = await feedback.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/feedback?report=wrong" }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } });
    const g200 = await feedback.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/feedback?report=tok" }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } });
    const list = await g200.json();
    check("feedback: report 503 no-secret / 403 wrong / 200 right", g503.status === 503 && g403.status === 403 && g200.status === 200);
    check("feedback: report returns stored notes newest-first", list.count >= 1 && list.feedback[0].text.length > 0);
    /* ticket numbering: each note gets an incrementing id, looked up by ?ticket so
       the owner can pair "ticket 42" to the app-state snapshot it carries */
    const t1 = await (await feedback.onRequestPost({ request: req("POST", { origin: GOOD, ip: "9.9.9.1", body: { text: "first ticket" } }), env })).json();
    const t2 = await (await feedback.onRequestPost({ request: req("POST", { origin: GOOD, ip: "9.9.9.2", body: { text: "second ticket", state: "SNAP42" } }), env })).json();
    const look = await (await feedback.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/feedback?report=tok&ticket=" + t2.id }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } })).json();
    const missing = await feedback.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/feedback?report=tok&ticket=999999" }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } });
    check("feedback: notes get incrementing ticket numbers, looked up by ?ticket (with app-state)",
      typeof t1.id === "number" && t2.id === t1.id + 1 && look.feedback && look.feedback.id === t2.id && look.feedback.state === "SNAP42" && missing.status === 404);
    check("feedback: new note starts open + untriaged", look.feedback.status === "open" && look.feedback.disposition === "new");
    /* disposition drives status: parked keeps it open, shipped/declined resolve it; junk ignored */
    const parked = await (await feedback.onRequestPost({ request: req("POST", { origin: GOOD, body: { report: "tok", id: t1.id, disposition: "parked" } }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } })).json();
    const shipped = await (await feedback.onRequestPost({ request: req("POST", { origin: GOOD, body: { report: "tok", id: t1.id, disposition: "shipped" } }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } })).json();
    const junk = await (await feedback.onRequestPost({ request: req("POST", { origin: GOOD, body: { report: "tok", id: t1.id, disposition: "banana" } }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } })).json();
    check("feedback: disposition drives status (parked=open, shipped=resolved, junk ignored)",
      parked.ticket.disposition === "parked" && parked.ticket.status === "open" &&
      shipped.ticket.disposition === "shipped" && shipped.ticket.status === "resolved" && !!shipped.ticket.resolvedAt &&
      junk.ticket.disposition === "shipped");   /* unchanged from the last valid set */
    /* triage lifecycle: mark resolved + record the solve + tag for commonality */
    const resolve = await (await feedback.onRequestPost({ request: req("POST", { origin: GOOD, body: { report: "tok", id: t2.id, status: "resolved", solve: "shipped the ask-box chips", category: "charts" } }), env: Object.assign({}, { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" }) })).json();
    const badTok = await feedback.onRequestPost({ request: req("POST", { origin: GOOD, body: { report: "WRONG", id: t2.id, status: "resolved" } }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } });
    const noId = await feedback.onRequestPost({ request: req("POST", { origin: GOOD, body: { report: "tok" } }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } });
    const badId = await feedback.onRequestPost({ request: req("POST", { origin: GOOD, body: { report: "tok", id: 999999, status: "resolved" } }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } });
    check("feedback: triage marks resolved + records solve/category (token-gated)",
      resolve.ok && resolve.ticket.status === "resolved" && resolve.ticket.solve === "shipped the ask-box chips" &&
      resolve.ticket.category === "charts" && !!resolve.ticket.resolvedAt &&
      badTok.status === 403 && noId.status === 400 && badId.status === 404);
    /* backfill: pre-ticketing notes (no id) get numbers; numbered notes untouched */
    const day2 = new Date().toISOString().slice(0, 10);
    await env.SMDATA.put("starmath-feedback/" + day2 + "/000-legacy.json", JSON.stringify({ text: "legacy note", t: "2026-07-08T00:00:00Z" }));
    const bf = await (await feedback.onRequestPost({ request: req("POST", { origin: GOOD, body: { report: "tok", backfill: true } }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } })).json();
    const legacyRec = JSON.parse(env.SMDATA.store.get("starmath-feedback/" + day2 + "/000-legacy.json"));
    check("feedback: backfill assigns ids to pre-ticketing notes only (idempotent)",
      bf.ok && bf.assigned.length === 1 && legacyRec.id > 0 && legacyRec.disposition === "new" &&
      (await (await feedback.onRequestPost({ request: req("POST", { origin: GOOD, body: { report: "tok", backfill: true } }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } })).json()).assigned.length === 0);
    const rep = await (await feedback.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/feedback?report=tok" }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } })).json();
    check("feedback: report carries commonality stats (open/resolved + byCategory + byDisposition)",
      rep.stats && rep.stats.resolved >= 1 && rep.stats.open >= 1 && rep.stats.byCategory.charts >= 1 &&
      rep.stats.byDisposition && rep.stats.byDisposition.shipped >= 1);
  }

  /* ---- metrics ---- */
  {
    const env = { SMDATA: mockR2() };
    const r = await metrics.onRequestPost({ request: req("POST", { origin: GOOD, ip: "9.9.9.9", body: { events: [{ t: "tour_done", n: 2 }, { t: "<bad name>", n: 1 }, { t: "zmode_kp", n: 700 }] } }), env });
    const key = [...env.SMDATA.store.keys()].filter((k) => k.startsWith("starmath-metrics/"))[0];
    const evs = JSON.parse(env.SMDATA.store.get(key));
    check("metrics: 200 + whitelist filters bad names + caps n at 500",
      r.status === 200 && evs.length === 2 && evs[0].t === "tour_done" && evs[1].n === 500);
    const g = await metrics.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/metrics?report=mt&days=7" }), env: { SMDATA: env.SMDATA, SM_METRICS_TOKEN: "mt" } });
    const agg = await g.json();
    check("metrics: report aggregates counts", g.status === 200 && agg.totals.tour_done === 2 && agg.totals.zmode_kp === 500);
    const g503 = await metrics.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/metrics?report=mt" }), env: { SMDATA: env.SMDATA } });
    check("metrics: report without secret env -> 503", g503.status === 503);
  }

  /* ---- push ---- */
  {
    const env = { SMDATA: mockR2() };
    const bad = await push.onRequestPost({ request: req("POST", { origin: GOOD, body: { sub: { endpoint: "not-a-url" } } }), env });
    const ok = await push.onRequestPost({ request: req("POST", { origin: GOOD, ip: "2.2.2.2", body: { sub: SUB, tz: "America/New_York" } }), env });
    const key = [...env.SMDATA.store.keys()].filter((k) => k.startsWith("starmath-push/"))[0];
    const rec = JSON.parse(env.SMDATA.store.get(key));
    check("push: bad sub 400 / happy 200 + tz stored", bad.status === 400 && ok.status === 200 && rec.tz === "America/New_York");
    await push.onRequestPost({ request: req("POST", { origin: GOOD, ip: "2.2.2.2", body: { sub: SUB, tz: "Not/A_Zone" } }), env });
    const rec2 = JSON.parse(env.SMDATA.store.get(key));
    check("push: garbage tz stored as empty (sender defaults it)", rec2.tz === "");
    const del = await push.onRequestDelete({ request: req("DELETE", { origin: GOOD, body: { endpoint: SUB.endpoint } }), env });
    check("push: DELETE removes the record", del.status === 200 && env.SMDATA.store.size >= 0 && ![...env.SMDATA.store.keys()].some((k) => k === key));
    /* cost review 2026-07-11: DELETE was the one unthrottled path — every call is a
       billable R2 op, so a hammer loop was an unbounded (if slow) bill dripper */
    let delLimited = null;
    for (let i = 0; i < 21; i++) delLimited = await push.onRequestDelete({ request: req("DELETE", { origin: GOOD, ip: "6.6.6.6", body: { endpoint: SUB.endpoint } }), env });
    check("push: DELETE is rate limited (21st from one IP -> 429)", delLimited.status === 429);
    /* audit 2026-07-10: only real browser push services may register (the store was
       an arbitrary-HTTPS beacon queue), and re-registration must keep lastSent
       (the catch-up window would double-send without it) */
    const ssrf = await push.onRequestPost({ request: req("POST", { origin: GOOD, ip: "2.2.2.3", body: { sub: { endpoint: "https://evil.example.com/hook", keys: { p256dh: "k", auth: "a" } } } }), env });
    check("push: non-push-service endpoints rejected (no SSRF beacon queue)", ssrf.status === 400);
    await push.onRequestPost({ request: req("POST", { origin: GOOD, ip: "2.2.2.4", body: { sub: SUB, tz: "Asia/Singapore" } }), env });
    const k2 = [...env.SMDATA.store.keys()].filter((k) => k.startsWith("starmath-push/"))[0];
    const withSent = JSON.parse(env.SMDATA.store.get(k2)); withSent.lastSent = "2026-07-09";
    env.SMDATA.store.set(k2, JSON.stringify(withSent));
    await push.onRequestPost({ request: req("POST", { origin: GOOD, ip: "2.2.2.4", body: { sub: SUB, tz: "Asia/Singapore" } }), env });
    check("push: re-registration preserves lastSent (no same-morning double send)",
      JSON.parse(env.SMDATA.store.get(k2)).lastSent === "2026-07-09");
  }

  /* ---- error beacon ---- */
  {
    const env = { SMDATA: mockR2() };
    const r1 = await errors.onRequestPost({ request: req("POST", { origin: GOOD, ip: "7.7.7.7", body: { msg: "TypeError: x is null", src: "app.js:42", state: "{\"dial\":\"x\"}" } }), env });
    const r2 = await errors.onRequestPost({ request: req("POST", { origin: GOOD, ip: "7.7.7.7", body: { msg: "TypeError: x is null", src: "app.js:42" } }), env });
    const keys = [...env.SMDATA.store.keys()].filter((k) => k.startsWith("starmath-errors/"));
    const rec = JSON.parse(env.SMDATA.store.get(keys[0]));
    check("errors: same fault twice = ONE object, count=2 (no crash-loop flood)",
      r1.status === 200 && r2.status === 200 && keys.length === 1 && rec.count === 2 && rec.state.includes("dial"));
    const empty = await errors.onRequestPost({ request: req("POST", { origin: GOOD, body: { msg: "  " } }), env });
    check("errors: empty message rejected", empty.status === 400);
    const g = await errors.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/errors?report=tok" }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } });
    const list = await g.json();
    check("errors: token-gated report aggregates", g.status === 200 && list.count === 1 && list.errors[0].count === 2);
    const g403 = await errors.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/errors?report=nope" }), env: { SMDATA: env.SMDATA, SM_REPORT_TOKEN: "tok" } });
    check("errors: wrong token 403", g403.status === 403);
  }

  /* ---- chat ---- */
  {
    const noStore = await chat.onRequestPost({ request: req("POST", { origin: GOOD, body: { q: "hi", sky: "" } }), env: {} });
    const noKey = await chat.onRequestPost({ request: req("POST", { origin: GOOD, body: { q: "hi", sky: "" } }), env: { SMDATA: mockR2() } });
    check("chat: fail closed — 503 without store, 503 without key", noStore.status === 503 && noKey.status === 503);
    /* happy path with a stubbed Anthropic + stubbed KB assets */
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, opts) => {
      if (String(url).includes("api.anthropic.com")) {
        const body = JSON.parse(opts.body);
        if (!body.system || !body.messages.length) return new Response("bad", { status: 400 });
        return new Response(JSON.stringify({ content: [{ type: "text", text: "Saturn is slow." }], stop_reason: "end_turn" }), { status: 200 });
      }
      return realFetch(url, opts);
    };
    try {
      const env = {
        SMDATA: mockR2(), ANTHROPIC_API_KEY: "k",
        ASSETS: { fetch: async () => new Response("# KB NOTE mock body") }
      };
      const r = await chat.onRequestPost({ request: req("POST", { origin: GOOD, ip: "3.3.3.3", body: { q: "why is saturn heavy?", sky: "LIVE" } }), env });
      const d = await r.json();
      check("chat: happy path returns answer + kb slugs", r.status === 200 && d.answer === "Saturn is slow." && Array.isArray(d.kb));
      /* 500s never leak internals */
      const boom = await chat.onRequestPost({ request: { headers: { get: () => { throw new Error("secret-stack /home/builder"); } } }, env });
      const bd = await boom.json();
      check("chat: exceptions return generic error, no internals", boom.status === 500 && !/builder|secret-stack/.test(bd.error));
    } finally { globalThis.fetch = realFetch; }
  }

  /* ---- Starseed fairness (audit 2026-07-09): no answer -> no seed spent ---- */
  {
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, opts) => {
      if (String(url).includes("api.anthropic.com")) return new Response("upstream down", { status: 500 });
      return realFetch(url, opts);
    };
    try {
      const env = { SMDATA: mockR2(), ANTHROPIC_API_KEY: "k", ASSETS: { fetch: async () => new Response("# KB") } };
      const r = await chat.onRequestPost({ request: req("POST", { origin: GOOD, ip: "7.7.7.7", body: { q: "hm?", sky: "LIVE" } }), env });
      const ipKey = [...env.SMDATA.store.keys()].filter((k) => k.includes("/chat-ip-"))[0];
      check("seeds: upstream failure refunds the per-IP seed (502 + counter back to 0)",
        r.status === 502 && ipKey && env.SMDATA.store.get(ipKey) === "0");
    } finally { globalThis.fetch = realFetch; }
    /* a GLOBAL-cap trip is not the user's fault: their per-IP bump is refunded */
    {
      const env2 = { SMDATA: mockR2() };
      const day = new Date().toISOString().slice(0, 10);
      await env2.SMDATA.put("starmath-rl/" + day + "/chat-GLOBAL", "5");
      const ctx = { env: env2, request: req("POST", { origin: GOOD, ip: "8.8.8.8" }) };
      const r2 = await util.rateLimit(ctx, "chat", 30, 5);
      const ipKey2 = [...env2.SMDATA.store.keys()].filter((k) => k.includes("/chat-ip-"))[0];
      const b2 = await r2.json();
      check("seeds: global-cap trip 429s as 'busy' AND refunds the per-IP bump",
        r2.status === 429 && /busy/.test(b2.error) && env2.SMDATA.store.get(ipKey2) === "0");
    }
    /* the GENERAL exception path must refund too (audit 2026-07-22): a THROWN
       Anthropic fetch used to return 500 with the per-IP counter still bumped */
    {
      const realFetch3 = globalThis.fetch;
      globalThis.fetch = async (url, opts) => {
        if (String(url).includes("api.anthropic.com")) throw new Error("socket reset mid-flight");
        return realFetch3(url, opts);
      };
      try {
        const env3 = { SMDATA: mockR2(), ANTHROPIC_API_KEY: "k", ASSETS: { fetch: async () => new Response("# KB") } };
        const r4 = await chat.onRequestPost({ request: req("POST", { origin: GOOD, ip: "6.6.6.6", body: { q: "boom?", sky: "LIVE" } }), env: env3 });
        const ipKey4 = [...env3.SMDATA.store.keys()].filter((k) => k.includes("/chat-ip-"))[0];
        check("seeds: THROWN post-charge exception refunds the per-IP seed (500 + counter back to 0)",
          r4.status === 500 && ipKey4 && env3.SMDATA.store.get(ipKey4) === "0");
      } finally { globalThis.fetch = realFetch3; }
    }
    /* counter writes that throw must DENY (fail closed), not become an unlimited pass */
    {
      const broken = mockR2(); broken.put = async () => { throw new Error("r2 down"); };
      const r3 = await util.rateLimit({ env: { SMDATA: broken }, request: req("POST", { origin: GOOD, ip: "9.9.9.9" }) }, "chat", 30, 400);
      check("seeds: rate-limit counter write failure fails CLOSED (429, not unlimited)", !!r3 && r3.status === 429);
    }
  }

  /* ---- SeedCounter DO: atomic counters (audit accepted-items pass, 2026-07-09) ---- */
  {
    const { SeedCounter } = await import("../push-sender/worker.js");
    const mkStorage = () => {
      const m = new Map(); let alarm = null;
      return { m,
        async get(k) { return m.get(k); }, async put(k, v) { m.set(k, v); }, async delete(k) { m.delete(k); },
        async list() { return m; }, async getAlarm() { return alarm; }, async setAlarm(t) { alarm = t; } };
    };
    const st = mkStorage();
    const dobj = new SeedCounter({ storage: st });
    const call = (op, body) => dobj.fetch(new Request("https://do/" + op, { method: "POST", body: JSON.stringify(body) })).then((r) => r.json());
    const b1 = await call("bump", { key: "k1", limit: 2 });
    const b2 = await call("bump", { key: "k1", limit: 2 });
    const b3 = await call("bump", { key: "k1", limit: 2 });
    const rf = await call("refund", { key: "k1" });
    const b4 = await call("bump", { key: "k1", limit: 2 });
    check("DO: bump enforces the limit, refund reopens exactly one slot",
      b1.ok && b2.ok && !b3.ok && rf.cur === 1 && b4.ok);
    const n1 = await call("next", { key: "seq", floor: 5 });   /* migrating in from R2 at 5 */
    const n2 = await call("next", { key: "seq", floor: 5 });
    check("DO: next continues from the migration floor (no restart-at-1 duplicate tickets)", n1.id === 6 && n2.id === 7);
    st.m.set("starmath-rl/2020-01-01/old", 9);
    await dobj.alarm();
    check("DO: daily sweep deletes stale dated keys, keeps sequences",
      !st.m.has("starmath-rl/2020-01-01/old") && st.m.get("seq") === 7);
  }
  /* the Pages side prefers the DO and falls back to R2 when it errors */
  {
    const mkNS = (broken) => {
      const m = new Map();
      return { m, idFromName: (n) => n, get: () => ({
        fetch: async (url, opts) => {
          if (broken) throw new Error("do down");
          const op = new URL(url).pathname.slice(1), body = JSON.parse(opts.body);
          let cur = m.get(body.key) || 0;
          if (op === "bump") { if (cur >= body.limit) return Response.json({ ok: false, cur }); m.set(body.key, ++cur); return Response.json({ ok: true, cur }); }
          if (op === "refund") { if (cur > 0) m.set(body.key, --cur); return Response.json({ ok: true, cur }); }
          if (op === "next") { cur = Math.max(cur, +body.floor || 0) + 1; m.set(body.key, cur); return Response.json({ id: cur }); }
          if (op === "peek") return Response.json({ cur });
          return new Response("bad", { status: 400 });
        } }) };
    };
    const ns = mkNS(false), env = { SMDATA: mockR2(), SMCOUNT: ns };
    const ctx = { env, request: req("POST", { origin: GOOD, ip: "5.5.9.9" }) };
    const a1 = await util.rateLimit(ctx, "chat", 1, 400);
    const a2 = await util.rateLimit(ctx, "chat", 1, 400);
    const r2untouched = ![...env.SMDATA.store.keys()].some((k) => k.includes("chat-ip-"));
    check("DO: rateLimit counts atomically via SMCOUNT (allow then deny; R2 untouched)",
      a1 === null && a2 && a2.status === 429 && r2untouched);
    const envB = { SMDATA: mockR2(), SMCOUNT: mkNS(true) };
    const b1 = await util.rateLimit({ env: envB, request: req("POST", { origin: GOOD, ip: "5.5.9.8" }) }, "chat", 30, 400);
    const r2used = [...envB.SMDATA.store.keys()].some((k) => k.includes("chat-ip-"));
    check("DO: a broken binding degrades to the R2 fallback (never breaks the ask)", b1 === null && r2used);
    check("token: constant-time compare accepts right, rejects wrong/empty",
      (await util.tokenOk("s3cret", "s3cret")) === true && (await util.tokenOk("s3cre7", "s3cret")) === false && (await util.tokenOk("", "s3cret")) === false);
  }

  /* ---- audit 2026-07-10: malformed asks are FREE (validate before charging) ---- */
  {
    const env = { SMDATA: mockR2(), ANTHROPIC_API_KEY: "k", ASSETS: { fetch: async () => new Response("# KB") } };
    const r = await chat.onRequestPost({ request: req("POST", { origin: GOOD, ip: "7.7.7.8", body: { q: "   " } }), env });
    const charged = [...env.SMDATA.store.keys()].some((k) => k.includes("/chat-ip-"));
    check("seeds: empty/malformed ask 400s WITHOUT spending a seed", r.status === 400 && !charged);
  }

  /* ---- audit 2026-07-10 source gates ---- */
  {
    const rd = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
    const dec = rd("web/decoder.js"), ppl = rd("web/people.js"), app = rd("web/app.js"),
      chatSrc = rd("functions/api/starmath/chat.js"), fb = rd("functions/api/starmath/feedback.js"),
      wk = rd("push-sender/worker.js"), pv = rd("web/privacy.html");
    check("privacy: telemetry dial label strips the person's name (Birth chart only)",
      /replace\(\/\^Birth chart\.\*\$\/, "Birth chart"\)/.test(dec));
    check("privacy: syncMe purges orphaned sm_me + /sm/me + push-notes; edit carries the marker",
      /function syncMe\(/.test(ppl) && /c\.delete\("\/sm\/me"\), c\.delete\("\/sm\/push-notes"\)/.test(ppl) && /wasMe/.test(ppl) && /if \(wasMe\) setMe\(person\)/.test(ppl));
    check("people: row actions resolve by identity (rowPerson + opaque data-id)",
      /function rowPerson\(/.test(ppl) && /data-id/.test(ppl) && /function byId\(/.test(ppl) && /rowPerson\(ev, \+sh\)/.test(ppl) && /rowPerson\(ev, \+del\)/.test(ppl));
    check("sheet: me-today open marks people ownership", /meAct !== "open"[\s\S]{0,220}dataset\.owner = "people"/.test(ppl));
    check("chat: sky cap raised to 9000 (person context no longer truncated)", /slice\(0, 9000\)/.test(chatSrc));
    check("push: worker delivery has a timeout", /AbortSignal\.timeout\(/.test(wk));
    check("feedback: voice response carries the private headers", /audio\/webm",\s*\n\s*"x-content-type-options": "nosniff"/.test(fb));
    check("dial: cold date-jump re-applies after the full grid loads", /pendingJumpJD/.test(app) && /sm:skyfull[\s\S]{0,120}applyJump\(pendingJumpJD\)/.test(app));
    check("privacy: Share-image disclosure present (hint + privacy page)",
      /Share image/.test(pv) && /name and birth details in what you send/.test(rd("web/index.html")));
    /* the backup file is a THIRD user-triggered path that carries birth data off
       the device, in plain text. It has to be disclosed like the other two, or
       the "what leaves your device" list is false by omission again. */
    check("privacy: backup file disclosed as a path birth data leaves the device (hint + privacy page)",
      /backup file contains every saved person's name, birth date, time and place in plain readable text/.test(pv) &&
      /cannot restore it for you/.test(pv) &&
      /a backup file holds all of them in plain text/.test(rd("web/index.html")));
  }

  /* ---- token brute-force throttle (audit 2026-07-09): 30 wrong guesses/day then 429 ---- */
  {
    const env = { SMDATA: mockR2(), SM_REPORT_TOKEN: "right" };
    let last403 = true;
    for (let i = 0; i < 30; i++) {
      const r = await errors.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/errors?report=guess" + i, ip: "6.6.6.1" }), env });
      if (r.status !== 403) last403 = false;
    }
    const r31 = await errors.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/errors?report=guess31", ip: "6.6.6.1" }), env });
    const good = await errors.onRequestGet({ request: req("GET", { url: "https://stars.example.com/api/starmath/errors?report=right", ip: "6.6.6.1" }), env });
    check("reports: wrong-token guesses throttle at 30/day (403...403 then 429), right token still works",
      last403 && r31.status === 429 && good.status === 200);
  }

  /* ---- audit source gates: contracts that must not regress ---- */
  {
    const rd = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
    const idx = rd("web/index.html"), ppl = rd("web/people.js"), dec = rd("web/decoder.js"),
      ui = rd("web/ui-shell.js"), sky = rd("web/sky-today.js"), gi = rd(".gitignore"), readme = rd("README.md");
    check("privacy: copy is scoped, not absolute (hint + README disclose the 2 user-triggered exceptions)",
      !/Birth data never leaves this phone/.test(idx) && /stays on this phone/.test(idx) &&
      /user-triggered exceptions/.test(readme));
    check("beacon: unhandledrejection applies the own-origin stack filter",
      /unhandledrejection/.test(ui) && /reason\.stack/.test(ui) && /location\.origin/.test(ui));
    check("sheet: decodeOut has owner marking (people guard + decoder claims)",
      /dataset\.owner !== "people"/.test(ppl) && (ppl.match(/dataset\.owner = "people"/g) || []).length >= 2 &&
      (dec.match(/dataset\.owner = "decoder"/g) || []).length >= 2);
    check("sheet: card-delete verifies identity before splicing", /delIx = byId\(people2, lastPerson\.id\)/.test(ppl));
    check("chat: in-flight guard (askBusy + sequence token) present",
      /askBusy/.test(dec) && /\+\+askSeq/.test(dec) && /seq !== askSeq/.test(dec));
    check("today: outer planets ride the tropical frame (outers() gate)",
      /function outers\(\)/.test(sky) && /"tropical" \? \["uranus", "neptune", "pluto"\]/.test(sky) &&
      (sky.match(/concat\(outers\(\)\)/g) || []).length >= 2);
    check("ops: .gitignore covers env/wrangler/key material + the staged upload",
      /\.env/.test(gi) && /\.wrangler\//.test(gi) && /\.dev\.vars/.test(gi) && /^\*\.keystore/m.test(gi) && /^\.deploy\//m.test(gi));
    check("csp hygiene: no inline on* handler attributes in index.html",
      !/onclick=|onchange=|onload=|oninput=/.test(idx));
    const pub = rd("tools/publish.mjs"), gen = rd("tools/site.mjs");
    check("ops: worker deploy command + DO migration in the generated worker config",
      /deploy:worker/.test(pub) && /deploy:worker/.test(rd("package.json")) && /new_sqlite_classes = \["SeedCounter"\]/.test(gen));
    check("retired: no Play store, tester-drive or update-nag code ships",
      !/tester-drive|update-nag|PLAY_URL|play\.google\.com/.test(idx + rd("web/get-app.js") + rd("web/ui-shell.js") + rd("web/manifest.json")));
    /* Play genAI-content policy: an AI answer must be reportable in-app.
       The footer link + delegated handler + styled anchor must all exist. */
    const decSrc = rd("web/decoder.js");
    check("genAI policy: brain answers carry an in-app 'flag this answer' -> feedback box",
      /ansFlag/.test(decSrc) && /flag this answer/.test(decSrc) &&
      /SMFeedback\.open\(\)/.test(decSrc) && /answer_flag/.test(decSrc) &&
      /\.ansFlag\{/.test(rd("web/index.html")));
  }

  /* ---- push-sender ops email (hourly, only when something is new) ---- */
  {
    const day = new Date().toISOString().slice(0, 10);
    const sent = [];
    let mailOk = true;
    const NOTIFY = { send: async (m) => { if (!mailOk) throw new Error("destination address not verified"); sent.push(m); } };
    const env = { SMDATA: mockR2(), NOTIFY, NOTIFY_TO: "owner@example.com", NOTIFY_FROM: "starmath@example.com",
      SITE_URL: "https://stars.example.com", SM_REPORT_TOKEN: "real-secret-token" };   /* no VAPID: tickles skip, email still runs */
    await env.SMDATA.put("starmath-feedback/" + day + "/123-abc.json", JSON.stringify({ id: 7, text: "moon looks broken on my phone", contact: "wa +94 77", voice: "starmath-feedback-voice/x.webm", t: "x" }));
    await env.SMDATA.put("starmath-errors/" + day + "/deadbeef.json", JSON.stringify({ msg: "TypeError: boom", count: 3 }));
    const logs = [];
    const realLog = console.log;
    console.log = (...a) => logs.push(a.join(" "));
    try {
      await sender.scheduled({}, env, {});
      const m = sent[0] || {};
      check("email: first run sends 1 email: subject counts, full note, contact, voice pointer, error x count",
        sent.length === 1 && m.to === "owner@example.com" && m.from === "starmath@example.com" &&
        m.subject === "Star Math: 1 new feedback, 1 new error" &&
        /FEEDBACK #7\nmoon looks broken on my phone/.test(m.text) && /Reply to: wa \+94 77/.test(m.text) &&
        /voice note attached/.test(m.text) && /ERROR \(x3\)\nTypeError: boom/.test(m.text));
      check("email: links to the reports but never carries the real token",
        /https:\/\/stars\.example\.com\/api\/starmath\/feedback\?report=YOUR-REPORT-TOKEN/.test(m.text) && !/real-secret-token/.test(m.text));
      await sender.scheduled({}, env, {});
      check("email: second run is silent (cursor advanced)", sent.length === 1);
      await env.SMDATA.put("starmath-feedback/" + day + "/456-def.json", JSON.stringify({ text: "another note", t: "y" }));
      mailOk = false;                                  /* e.g. Email Routing not finished yet */
      await sender.scheduled({}, env, {});
      check("email: a failed send is logged, not thrown", sent.length === 1 && logs.some((l) => /ops email failed, will retry next hour/.test(l)));
      mailOk = true;
      await sender.scheduled({}, env, {});
      check("email: failed send does NOT advance cursor (retries next hour)",
        sent.length === 2 && /another note/.test(sent[1].text) && !/moon looks broken/.test(sent[1].text));
      const quiet = { SMDATA: mockR2(), NOTIFY };
      await quiet.SMDATA.put("starmath-feedback/" + day + "/9.json", JSON.stringify({ text: "x" }));
      await sender.scheduled({}, quiet, {});
      check("email: off unless NOTIFY_TO + NOTIFY_FROM are set", sent.length === 2);
    } finally { console.log = realLog; }
  }

  /* ---- deploy staging: config.env values reach the generated files, nothing
     owner-specific ships, and a placeholder can never go out unfilled ---- */
  {
    const site = await import("../tools/site.mjs");
    const { readFileSync: rf, existsSync: ex } = await import("node:fs");
    const { join } = await import("node:path");
    const cfg = { SITE_URL: "https://stars.example.com", CONTACT_EMAIL: "owner@example.com", NOTIFY_TO: "owner@example.com",
      NOTIFY_FROM: "starmath@example.com", PAGES_PROJECT: "starmath-test", WORKER_NAME: "sm-push-test", R2_BUCKET: "sm-data-test",
      VAPID_PUBLIC: "B" + "x".repeat(86), CLOUDFLARE_ACCOUNT_ID: "" };
    const shipped = site.readConfig();   /* the config.env that ships, blanks and all */
    check("deploy: shipped config.env parses every key (incl. digit names like R2_BUCKET)",
      site.KEYS.every((k) => k in shipped) && shipped.R2_BUCKET === "starmath-data" &&
      shipped.WORKER_NAME === "starmath-push-sender" && site.problems(shipped).every((p) => !/R2_BUCKET|WORKER_NAME/.test(p)));
    check("deploy: config validation accepts a full config, rejects a bad URL / missing key",
      site.problems(cfg).length === 0 &&
      site.problems({ ...cfg, SITE_URL: "stars.example.com" }).length === 1 &&
      site.problems({ ...cfg, VAPID_PUBLIC: "" }).length === 1 &&
      site.problems({ ...cfg, NOTIFY_FROM: "" }).length === 1 &&
      site.problems({ ...cfg, NOTIFY_TO: "", NOTIFY_FROM: "" }).length === 0);
    const { mkdtempSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const OUT = mkdtempSync(join(tmpdir(), "sm-stage-"));   /* never touch a real .deploy/ mid-publish */
    const D = site.stageSite(cfg, "123", OUT);
    const app = join(D, "dist", "starmath");
    const idx = rf(join(app, "index.html"), "utf8"), pv = rf(join(app, "privacy.html"), "utf8"), pj = rf(join(app, "push.js"), "utf8");
    const wt = rf(join(D, "wrangler.toml"), "utf8");
    check("deploy: site staging fills site URL, contact, push key and stamps versions",
      /content="https:\/\/stars\.example\.com\/starmath\/og\.png"/.test(idx) && /mailto:owner@example\.com/.test(pv) &&
      pj.includes('var PUB = "' + cfg.VAPID_PUBLIC + '"') && /src="app\.js\?v=123"/.test(idx) &&
      !/%%[A-Z_]+%%/.test(idx + pv + pj));
    check("deploy: site staging carries functions, KB notes, headers, redirect and bindings",
      ex(join(D, "functions", "api", "starmath", "chat.js")) && ex(join(app, "kb", "sidereal-lahiri.md")) &&
      ex(join(D, "package.json")) &&   /* without it wrangler climbs to the repo root and drops every binding */
      ex(join(D, "dist", "_headers")) && /\/starmath\/  302/.test(rf(join(D, "dist", "_redirects"), "utf8")) &&
      /name = "starmath-test"/.test(wt) && /bucket_name = "sm-data-test"/.test(wt) && /script_name = "sm-push-test"/.test(wt));
    const W = site.stageWorker(cfg, { out: OUT });
    const ww = rf(join(W, "wrangler.toml"), "utf8");
    const W2 = rf(join(site.stageWorker({ ...cfg, NOTIFY_TO: "", NOTIFY_FROM: "" }, { out: OUT }), "wrangler.toml"), "utf8");
    check("deploy: worker config carries vars + send_email only when email is on",
      /name = "sm-push-test"/.test(ww) && /\[\[send_email\]\]/.test(ww) && /destination_address = "owner@example\.com"/.test(ww) &&
      /SITE_URL = "https:\/\/stars\.example\.com"/.test(ww) && /new_sqlite_classes = \["SeedCounter"\]/.test(ww) &&
      !/send_email/.test(W2) && /NOTIFY_TO = ""/.test(W2) && ex(join(W, "package.json")));
    let threw = false;
    try { site.stageSite({ ...cfg, VAPID_PUBLIC: "%%VAPID_PUBLIC%%" }, "1", OUT); } catch (e) { threw = /still has %%VAPID_PUBLIC%%/.test(e.message); }
    check("deploy: an unfilled placeholder stops the publish", threw);
    const { rmSync } = await import("node:fs");
    rmSync(OUT, { recursive: true, force: true });
  }

  /* ---- data invariant: sky-core.js MUST be an exact slice of sky.js for EVERY
     body (audit 2026-07-08 P1: a 30-day-aligned slicer drifted the 12/24-day outer
     planets ~0.36 deg). Interpolate both grids across the core window; must agree. ---- */
  {
    const rd = (f) => JSON.parse(readFileSync(new URL("../web/data/" + f, import.meta.url), "utf8")
      .replace(/^\s*window\.SKY\s*=\s*/, "").replace(/;\s*$/, ""));
    const lonAt = (lons, step, jd0, jd) => {
      const i = (jd - jd0) / step, n = lons.length;
      if (i <= 0) return lons[0];
      if (i >= n - 1) return lons[n - 1];
      const k = Math.floor(i), f = i - k, a = lons[k];
      let d = lons[k + 1] - a; if (d > 180) d -= 360; if (d < -180) d += 360;
      return ((a + d * f) % 360 + 360) % 360;
    };
    const core = rd("sky-core.js"), full = rd("sky.js"), fByKey = {};
    full.bodies.forEach((b) => (fByKey[b.key] = b));
    let worst = 0, bad = "";
    for (const cb of core.bodies) {
      const fb = fByKey[cb.key];
      for (let jd = core.jd0; jd <= core.jd1; jd += 5) {
        let dd = Math.abs(lonAt(cb.lons, cb.step, core.jd0, jd) - lonAt(fb.lons, fb.step, full.jd0, jd));
        if (dd > 180) dd = 360 - dd;
        if (dd > worst) { worst = dd; bad = cb.key; }
      }
    }
    check("data: sky-core is an exact slice of sky.js for every body (incl outer planets)",
      core.core === true && worst < 1e-6, "worst " + worst.toExponential(2) + " deg (" + bad + ")");

    /* terminal coverage + generation identity (audit 2026-07-22): every body
       must BRACKET the advertised jd1 (floor-division used to leave Neptune and
       Pluto 17 days short, silently clamped client-side), and core + full must
       carry the SAME dataset generation id (the runtime swap gate refuses a
       mismatched pair). */
    const shortBodies = full.bodies.filter((b) => full.jd0 + (b.lons.length - 1) * b.step < full.jd1).map((b) => b.key);
    check("data: every body brackets the advertised jd1 (no terminal clamp)", shortBodies.length === 0, shortBodies.join(","));
    check("data: core + full carry the same generation id", !!full.gen && core.gen === full.gen, "gen=" + (full.gen || "MISSING"));
  }

  /* ---- service-worker generation ratchet (audit 2026-07-22): shipped web/
     assets must not change without an sw.js RT bump + a lock refresh. Workflow
     on drift: bump RT in web/sw.js, then run node tools/update-sw-lock.mjs. ---- */
  {
    const { computeSwLock } = await import("../tools/update-sw-lock.mjs");
    const now = computeSwLock();
    let lock = null;
    try { lock = JSON.parse(readFileSync(new URL("./sw-generation.json", import.meta.url), "utf8")); } catch (e) {}
    check("sw: web assets match the recorded generation lock (RT bump discipline)",
      !!lock && lock.rt === now.rt && lock.hash === now.hash,
      lock ? "lock " + lock.rt + "/" + lock.hash.slice(0, 8) + " vs now " + now.rt + "/" + now.hash.slice(0, 8)
           : "NO LOCK FILE — run node tools/update-sw-lock.mjs");
    /* cache maintenance must never poison a good response (audit 2026-07-31):
       the SWR chain settles put/prune EITHER WAY, then returns the fresh r */
    const swSrc = readFileSync(new URL("../web/sw.js", import.meta.url), "utf8");
    check("sw: cache-write failure cannot reject a fresh 200 (settle-both, then return r)",
      /\.then\(function \(\) \{ return r; \}, function \(\) \{ return r; \}\)/.test(swSrc));
  }

  /* push-cron must have a morning CATCH-UP window (so a missed exact-8am tick still
     lands) AND once-a-day dedup (so the catch-up tick can't double-send) */
  {
    const w = readFileSync(new URL("../push-sender/worker.js", import.meta.url), "utf8");
    check("push-cron: morning catch-up window + once-a-day dedup",
      /CATCHUP_HOURS\s*=\s*\d/.test(w) && /lh >= DELIVER_HOUR \+ CATCHUP_HOURS/.test(w) && /sub\.lastSent === ld/.test(w));
  }

  /* the decode top-and-tail used to be byte-identical every time (tester flagged
     "Right, so:" as repetitive). Openers + footers + spinner must be pools the
     renderer/spinner rotate through, not one hard-coded string. */
  {
    const dec = readFileSync(new URL("../web/decoder.js", import.meta.url), "utf8");
    const openers = (dec.match(/var OPENERS = \[([\s\S]*?)\];/) || [])[1] || "";
    const footers = (dec.match(/var FOOTERS = \[([\s\S]*?)\];/) || [])[1] || "";
    check("decode: opener/footer/spinner rotate (no single hard-coded header)",
      (openers.match(/"/g) || []).length >= 12 &&        // >=6 opener strings
      (footers.match(/"/g) || []).length >= 8 &&
      /<h3>" \+ pick\(OPENERS/.test(dec) &&
      /pick\(FOOTERS/.test(dec) && /pick\(LOADING/.test(dec) &&
      !/<h3>Right, so:<\/h3>/.test(dec));
    const chat = readFileSync(new URL("../functions/api/starmath/chat.js", import.meta.url), "utf8");
    check("decode: brain told NOT to label the closer 'Verdict:'",
      /NO closer label/.test(chat) && /"Verdict:"/.test(chat) && !/End on the blunt verdict\./.test(chat));
    check("decode: 'what's a starseed' gets BOTH the New Age meaning + the app's ask-credit",
      /STARSEED \(a deliberate double meaning/.test(chat) && /credit each question here spends/.test(chat));
  }

  /* the type-and-Decode box is a peak feature; it must ship prominent (accent
     border driven by the per-theme --accent-rgb) and reachable by the tour. */
  {
    const html = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
    const tour = readFileSync(new URL("../web/ui-shell.js", import.meta.url), "utf8");
    /* the `inset` shorthand is ignored by old Samsung Internet / Chrome (< late 2020),
       so the fixed full-screen layers (sky gradient, scrim, modals) collapse and a
       light theme fell back to flat white on a tester's Galaxy S9. Use longhand. */
    check("css: no inset shorthand PROPERTY (old-browser safe; use top/right/bottom/left)",
      !/inset:\s*[-0-9]/.test(html));   /* box-shadow's `inset` keyword has no colon, so it's untouched */
    {
      const ppl = readFileSync(new URL("../web/people.js", import.meta.url), "utf8");
      check("people: saved-chart cap enforced on BOTH add paths (form + shared-link import)",
        /var MAX_PEOPLE = \d+;/.test(ppl) && (ppl.match(/people\.length >= MAX_PEOPLE/g) || []).length >= 2);
      /* data-loss forensics (2026-08-03): a tester lost their charts and NOTHING
         in telemetry could tell a silent wipe from a user delete. Four gates so
         the next occurrence is diagnosable rather than a guess. */
      check("people: an unreadable list is preserved + reported, never silently discarded",
        /var SALVAGE = "sm_people_salvage"/.test(ppl) &&
        /!Array\.isArray\(list\)/.test(ppl) &&
        /localStorage\.setItem\(SALVAGE/.test(ppl) &&
        /smTrack\("list_parse_fail"\)/.test(ppl));
      check("people: the cache-restore write is guarded (quota can't kill the whole recovery chain)",
        /try \{ localStorage\.setItem\(KEY, JSON\.stringify\(list\)\); \}\s*\n?\s*catch \(e\) \{ window\.smTrack && smTrack\("list_restore_fail"\); return false; \}/.test(ppl));
      check("people: BOTH delete paths are tracked (a user delete must not look like a wipe)",
        (ppl.match(/smTrack\("chart_deleted"\)/g) || []).length >= 2);
      /* the row ✕ deleted instantly while the chart-view delete confirmed. Same
         irreversible action, two standards. Cancels are tracked so mis-tap
         frequency becomes visible instead of assumed. */
      check("people: BOTH delete paths confirm first, and backing out is tracked",
        (ppl.match(/confirm\("Delete "/g) || []).length >= 2 &&
        /smTrack\("chart_delete_cancelled"\)/.test(ppl) &&
        /var people = load\(\), dIx = byId\(people, gone\.id\);/.test(ppl));
      /* backup/restore (2026-08-03): a file the user holds is the only defence
         against a browser data-clear. Source gates for the properties the
         round-trip smoke can't see. */
      {
        const bk = readFileSync(new URL("../web/backup.js", import.meta.url), "utf8");
        check("backup: UI is wired to the REAL data layer (no parallel storage path)",
          /window\.SMPeople = \{ exportAll: exportAll, importAll: importAll/.test(ppl) &&
          /var p = window\.SMPeople/.test(bk) && /p\.exportAll\(\)/.test(bk) && /p\.importAll\(data\)/.test(bk) &&
          !/localStorage\./.test(bk) &&                          /* backup.js must never reach into storage itself */
          /<script src="backup\.js">/.test(html));
        check("backup: imported records go through the same clamp as a shared link",
          /var p = clean\(payload\.people\[i\]\);/.test(ppl) &&
          /if \(list\.length >= MAX_PEOPLE\) \{ res\.overflow\+\+; continue; \}/.test(ppl) &&
          /if \(sig\(list\[j\]\) === sig\(p\)\) \{ dup = true/.test(ppl));
        check("backup: the 'me' marker is restored only when that person is actually present",
          /if \(payload\.me\) \{[\s\S]{0,320}?if \(sig\(list\[k\]\) === payload\.me\)/.test(ppl));
        check("backup: success is claimed only when the share resolves (cancelling is not a backup)",
          /navigator\.share\(\{ files: \[f\], title: "Star Math charts" \}\)\.then\(function \(\) \{\s*\n?\s*say\(ok\);/.test(bk));
      }
      check("people: lost-list canary + durable-storage request are wired at boot",
        /function lossCanary\(/.test(ppl) && /smTrack\(hadMe \? "data_lost_me" : "data_lost_seen"\)/.test(ppl) &&
        /navigator\.storage\.persist\(\)/.test(ppl) &&
        /hydrateFromCache\(\)\.then\(lossCanary\)/.test(ppl) && /requestDurableStorage\(\);/.test(ppl));
      const ui = readFileSync(new URL("../web/ui-shell.js", import.meta.url), "utf8");
      check("feedback: any action ends an in-progress recording (close + Send call stopRec, then finalize)",
        /function stopRec\(\)/.test(ui) && /function close\(\) \{\s*\n?\s*stopRec\(\);/.test(ui) &&
        /if \(stopRec\(\)\)/.test(ui) && /pendingSend = true/.test(ui));
    }
    check("ask-box: prominent (id + accent border) + inviting label + in the tour",
      /id="askBox"/.test(html) &&
      /\.ask\{[^}]*rgba\(var\(--accent-rgb\)/.test(html) &&
      /<label for="q">Ask the sky<\/label>/.test(html) &&
      /sel: "#askBox"/.test(tour));
  }

  /* Starseeds: brain-asks are capped per IP/day to bound LLM token spend, and the
     server must REPORT the remaining count so the client meter is honest. usageLeft
     only reads (never bumps), so surfacing the number can't itself cost a decode. */
  {
    const chat = readFileSync(new URL("../functions/api/starmath/chat.js", import.meta.url), "utf8");
    const util = readFileSync(new URL("../functions/api/starmath/_util.js", import.meta.url), "utf8");
    const capM = chat.match(/const PER_IP_DAILY = (\d+);/);
    const cap = capM ? +capM[1] : 0;
    check("starseeds: server caps brain-asks per day (10..60) and returns the remaining count",
      cap >= 10 && cap <= 60 &&
      /seeds:\s*\{\s*left:\s*left,\s*cap:\s*PER_IP_DAILY\s*\}/.test(chat) &&
      /usageLeft\(context, "chat", PER_IP_DAILY\)/.test(chat));
    check("starseeds: usageLeft is read-only (no bump/put on the counter)",
      /export async function usageLeft/.test(util) &&
      !/put\(/.test(util.slice(util.indexOf("usageLeft"))));
    /* the aggregate dollar backstop must stay bounded (was 1500 ~= $75/day; now 400) */
    const gM = chat.match(/const GLOBAL_DAILY = (\d+);/);
    check("starseeds: global daily backstop is bounded (<=500) + cost model documented",
      gM && +gM[1] <= 500 &&
      /GLOBAL_DAILY/.test(readFileSync(new URL("../docs/OPERATIONS.md", import.meta.url), "utf8")));
  }

  const failed = results.filter((r) => !r.ok);
  console.log("\nStar Math function tests: " + (failed.length ? "FAILED (" + failed.length + "/" + results.length + ")" : "PASSED (" + results.length + "/" + results.length + ")"));
  process.exit(failed.length ? 1 : 0);
}
main().catch((e) => { console.error("Star Math function tests: FAILED (harness threw: " + e.message + ")"); process.exit(1); });
