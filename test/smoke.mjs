/* Star Math browser smoke: serves web/ locally, drives system Chrome headless
   through the real user flows, and prints an explicit verdict line per test.
   Exit code is honest: 0 only if every test passed (never trust a piped grep).
   Run: npm test   (needs puppeteer-core + a local Chrome; CHROME env overrides) */
import puppeteer from "puppeteer-core";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..", "web");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json",
  ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/json" };

const ALEX = { name: "Alex", y: 1990, mo: 5, d: 15, hh: 14, mm: 30, lat: 51.51, lon: -0.13, tz: 0, place: "London", zone: "Europe/London" };
const SAM = { name: "Sam", y: 1988, mo: 11, d: 2, hh: 9, mm: 0, lat: 6.93, lon: 79.85, tz: 330, place: "Colombo", zone: "Asia/Colombo" };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer(async (req, res) => {
      try {
        let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
        /* the Pages Functions (metrics/errors/chat) aren't part of the static smoke;
           stub them 204 so a real beacon POST doesn't 404 into the console gate */
        if (p.startsWith("/api/")) { res.writeHead(204).end(); return; }
        if (p.endsWith("/")) p += "index.html";
        const fp = normalize(join(ROOT, p));
        if (!fp.startsWith(ROOT)) { res.writeHead(403).end(); return; }
        const body = await readFile(fp);
        res.writeHead(200, { "content-type": MIME[extname(fp)] || "application/octet-stream" });
        res.end(body);
      } catch { res.writeHead(404).end("not found"); }
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

const results = [];
let page, errors;
function check(name, ok, detail) {
  results.push({ name, ok });
  console.log((ok ? "PASS" : "FAIL") + "  " + name + (detail ? "  [" + detail + "]" : ""));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const srv = await serve();
  const url = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--no-sandbox"] });
  try {
    page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
    errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));

    /* ---- 1. boot ---- */
    await page.goto(url, { waitUntil: "networkidle0", timeout: 30000 });
    await page.waitForFunction("window.SM && window.SMLore && window.SMCore && document.querySelector('#tbody tr')", { timeout: 15000 });
    const boot = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      starfield: !!(document.getElementById("sf-far") && document.querySelector("canvas#map")),
      tbodyRows: document.querySelectorAll("#tbody tr").length,
      todayCard: !!document.querySelector("#today"),
      calCard: !!document.querySelector("#cal"),
      fbCard: !!document.querySelector("#fbSend")
    }));
    check("boot: dial + starfield + cards render", boot.starfield && boot.tbodyRows >= 13 && boot.todayCard && boot.calCard && boot.fbCard, "rows=" + boot.tbodyRows);
    /* ---- 1b. LAZY LOAD: boots on the small core slice, then the background loader
       fetches the full 1900-2100 grid and swaps it in (no reload). By networkidle0
       the swap has run, so the window reaches ~2100 and a far date is computable. ---- */
    const lazy = await page.evaluate(() => {
      const y = (jd) => new Date((jd - 2440587.5) * 86400000).getUTCFullYear();
      const far = window.SM.bodyAt("sun", window.SM.window.jd1 - 1000);  // ~2097, needs the full grid
      return { full: window.__smSkyFull === true, jd1y: y(window.SM.window.jd1),
        farOk: !!far && typeof far.lon === "number" && far.lon >= 0 && far.lon < 360 };
    });
    check("lazy-load: full 1900-2100 grid swapped in over the core slice", lazy.full && lazy.jd1y >= 2099 && lazy.farOk, "jd1=" + lazy.jd1y);
    /* tester feedback 2026-07-08: the dial must open PAUSED, ON NOW — auto-play
       drifted "today" a month per minute and poisoned the brain's answers */
    const clock = await page.evaluate(() => ({
      paused: document.getElementById("play").textContent.indexOf("Play") >= 0,
      onNow: Math.abs(window.SM.getJD() - window.SM.nowJD()) < 0.1
    }));
    check("boot: dial opens paused, on now (motion is opt-in)", clock.paused && clock.onNow);
    check("boot: no horizontal overflow", boot.overflow === 0, boot.overflow + "px");
    /* ---- 1c. first-run intro modal (replaces the auto-fading coach bar): shows on
       a fresh load, "Got it" dismisses + sets the once-ever flag. Dismiss it here so
       its full-screen overlay doesn't block the interaction gates below. ---- */
    const intro = await page.evaluate(() => {
      const m = document.getElementById("introModal");
      const shown = !!m && !m.hidden;
      const webThanks = !!m.querySelector(".play-thanks");   /* web first-run: never thanked for a download */
      if (shown) document.getElementById("introGot").click();
      let flag = null; try { flag = localStorage.getItem("sm_intro_seen"); } catch (e) {}
      return { shown, dismissed: !!m && m.hidden, flag, webThanks };
    });
    check("intro: first-run modal shows, Got-it dismisses + sets once-ever flag",
      intro.shown && intro.dismissed && intro.flag === "1");
    check("intro: first-run carries NO Play thank-you line (Play build retired)", !intro.webThanks);

    /* ---- 1c3. guided tour (tester 2026-08-11): the tip must NOT auto-advance
       (3.5s raced past anyone who tapped the thing being demoed), must sit at
       the TOP (the old centred tip covered its own target), advancing must
       close any sheet the user opened trying a step, and × ends the tour. ---- */
    {
      const t0 = await page.evaluate(() => {
        document.getElementById("tourBtn").click();
        const tip = document.querySelector(".tour-tip");
        return { present: !!tip, first: !!tip && /1\/7/.test(tip.textContent) };
      });
      await sleep(4500);                                  /* old timer fired at 3.5s */
      const t1 = await page.evaluate(() => {
        const tip = document.querySelector(".tour-tip");
        const r = tip ? tip.getBoundingClientRect() : null;
        return { still1: !!tip && /1\/7/.test(tip.textContent),
          topAnchored: !!r && r.top < innerHeight * 0.3 };
      });
      const t2 = await page.evaluate(() => {
        document.querySelector("#tbody tr").click();      /* user tries the thing */
        const trayOpen = document.getElementById("tray").classList.contains("show");
        document.querySelector(".tour-tip").click();      /* Next */
        const tip2 = document.querySelector(".tour-tip");
        return { trayOpen, advanced: !!tip2 && /2\/7/.test(tip2.textContent),
          trayClosed: !document.getElementById("tray").classList.contains("show") };
      });
      const t3 = await page.evaluate(() => {
        document.querySelector(".tour-tip .tour-end").click();
        return { gone: !document.querySelector(".tour-tip") };
      });
      check("tour: no auto-advance, tip anchored top (never over its target)",
        t0.present && t0.first && t1.still1 && t1.topAnchored);
      check("tour: Next closes any open sheet; x ends the tour",
        t2.trayOpen && t2.advanced && t2.trayClosed && t3.gone);
    }

    /* ---- 1c4. Play visibility (tester 2026-08-11): pressing Play with the
       dial scrolled away must bring the dial back into view. ---- */
    {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await sleep(250);
      await page.evaluate(() => document.getElementById("play").click());
      await sleep(1400);                                  /* smooth scroll settles */
      const pv = await page.evaluate(() => {
        const r = document.getElementById("map").getBoundingClientRect();
        const overlap = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
        document.getElementById("play").click();          /* pause again */
        return { visible: overlap > r.height * 0.5 };
      });
      await page.evaluate(() => { document.getElementById("now").click(); window.scrollTo(0, 0); });
      check("play: pressing Play scrolls the dial back into view", pv.visible);
    }

    /* ---- 1c5. iOS install hint: an iPhone SAFARI visitor (not standalone)
       gets the Add-to-Home-Screen line; dismissing sticks across loads; the
       desktop/Android page never shows it (this page has no iOS UA). ---- */
    {
      const pI = await browser.newPage();
      await pI.setUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1");
      await pI.goto(url, { waitUntil: "load", timeout: 30000 });
      const i0 = await pI.evaluate(() => {
        const b = document.getElementById("getAppBar");
        const ok = !!b && /Add to Home Screen/.test(b.textContent);
        if (b) b.querySelector(".ga-x").click();
        return { shown: ok, gone: !document.getElementById("getAppBar") };
      });
      await pI.goto(url, { waitUntil: "load", timeout: 30000 });
      const i1 = await pI.evaluate(() => {
        const again = !!document.getElementById("getAppBar");
        localStorage.removeItem("sm_ioshint_dismissed");   /* leave no trace */
        return { again };
      });
      await pI.close();
      const noBar = await page.evaluate(() => !document.getElementById("getAppBar"));
      check("iOS hint: Safari visitor sees Add-to-Home-Screen line, dismissal sticks, others never do",
        i0.shown && i0.gone && !i1.again && noBar);
    }

    /* ---- 1c2. starter questions (metrics 2026-07-11: 50 visits -> 3 brain asks).
       Must run BEFORE anything fills decodeOut — content in the sheet kills the row
       by design. Tap fills the box + nudges Decode, never auto-spends a seed. ---- */
    const starters = await page.evaluate(() => {
      const el = document.getElementById("askStarters");
      const chips = el ? el.querySelectorAll(".st-chip") : [];
      const n = chips.length;
      const text = n ? chips[0].textContent : "";
      if (n) chips[0].click();
      const q = document.getElementById("q");
      const filled = q && q.value === text && text.length > 10;
      const rowGone = el.children.length === 0;
      const nudged = document.getElementById("go").classList.contains("nudge");
      const noAutoRun = !document.getElementById("decodeOut").classList.contains("show");
      q.value = ""; q.dispatchEvent(new Event("input"));   /* leave the box clean for later gates */
      return { n, filled, rowGone, nudged, noAutoRun };
    });
    check("starters: 3 one-tap questions render, tap fills box + nudges Decode, no auto-spend",
      starters.n === 3 && starters.filled && starters.rowGone && starters.nudged && starters.noAutoRun);

    /* ---- 1d. Starseeds meter: shows the day's remaining brain-asks on load, and
       drops to a clear out-state at zero (server is the real gate; this mirrors it). ---- */
    const seeds = await page.evaluate(() => {
      const el = document.getElementById("seeds");
      const boot = el ? el.textContent : "";
      window.SMDecode.seedsForTest.set(12, 30);
      const mid = document.getElementById("seeds").textContent;
      window.SMDecode.seedsForTest.set(0);
      const out = document.getElementById("seeds");
      const outState = out.classList.contains("out") && /Out of Starseeds/.test(out.textContent);
      const zeroLeft = window.SMDecode.seedsForTest.left();
      window.SMDecode.seedsForTest.set(11, 11);   /* full allowance at the real cap */
      const full = document.getElementById("seeds").textContent;
      return { bootHasSeeds: /Starseed/.test(boot), mid, zeroLeft, outState, full };
    });
    check("starseeds: meter renders on load, counts down, shows out-state at zero",
      seeds.bootHasSeeds && /\b12 Starseeds\b/.test(seeds.mid) && seeds.zeroLeft === 0 && seeds.outState);
    /* tester-suggested cap (2026-07-11): 11/day, and the full meter owns WHY it's 11 */
    check("starseeds: full 11/11 meter carries the star people's number nod",
      /\b11 Starseeds today, the star people's number/.test(seeds.full));

    /* ---- genAI-content policy: every brain answer's footer carries "flag this
       answer", which opens the in-app feedback box (whose snapshot already
       holds the last Q&A) — report-without-leaving-the-app, as Play requires. ---- */
    const flag = await page.evaluate(() => {
      const out = document.getElementById("decodeOut");
      const keep = out.innerHTML;
      out.innerHTML = "<p class='src'>note · <a href='#' class='ansFlag'>flag this answer</a></p>";
      document.querySelector("#decodeOut .ansFlag").click();
      const modal = document.getElementById("fbModal");
      const openNow = !!modal && !modal.hidden;
      const ta = document.getElementById("fbText");
      const prefilled = !!ta && /Flagging this answer/.test(ta.value);
      if (window.SMFeedback) SMFeedback.close();
      if (ta) ta.value = "";
      out.innerHTML = keep;
      return { openNow, prefilled };
    });
    check("genAI flag: 'flag this answer' opens the feedback box in-app, prefilled",
      flag.openNow && flag.prefilled);

    /* ---- 1e. cheat catch: a hand-edited seed count (above the cap) is clamped AND
       flagged, and the "cheat the stars" easter egg fires. ---- */
    const cheat = await page.evaluate(() => {
      const today = new Date().toISOString().slice(0, 10);
      localStorage.setItem("sm_seeds", JSON.stringify({ day: today, left: 9999 }));
      const clamped = window.SMDecode.seedsForTest.left();     // reads state -> clamps + flags
      const flagged = window.SMDecode.seedsForTest.tampered();
      const out = document.getElementById("decodeOut");
      window.SMDecode.seedsForTest.cheat(out);
      const winked = /cheat the stars/i.test(out.textContent);
      out.classList.remove("show");
      window.SMDecode.seedsForTest.set(11, 11);               // reset so later gates see a clean meter
      return { clamped, flagged, winked };
    });
    check("starseeds: hand-edited count clamped + flagged, cheat easter egg fires",
      cheat.clamped === 11 && cheat.flagged === true && cheat.winked);

    /* ---- 1f. error beacon only reports OUR scripts. A tester's Cloudflare analytics
       beacon (.at() on Chrome 90) + browser-extension throws were paging the owner. ---- */
    const beacon = await page.evaluate(() => {
      const n0 = (window.SMErrors || []).length;
      window.dispatchEvent(new ErrorEvent("error", { message: "TypeError: t.entries.at is not a function", filename: "https://static.cloudflareinsights.com/beacon.min.js", lineno: 1 }));
      window.dispatchEvent(new ErrorEvent("error", { message: "ext blew up", filename: "chrome-extension://abcd/inject.js", lineno: 2 }));
      window.dispatchEvent(new ErrorEvent("error", { message: "Script error.", filename: "", lineno: 0 }));
      const nForeign = (window.SMErrors || []).length;
      window.dispatchEvent(new ErrorEvent("error", { message: "TypeError: ours actually broke", filename: location.origin + "/starmath/decoder.js", lineno: 5 }));
      const nOurs = (window.SMErrors || []).length;
      return { foreignIgnored: nForeign === n0, oursKept: nOurs === n0 + 1 };
    });
    check("beacon: ignores third-party errors (CF beacon / extensions / opaque), keeps ours",
      beacon.foreignIgnored && beacon.oursKept);

    /* ---- 1f2. promise rejections get the same own-origin discipline (audit 2026-07-09) ---- */
    const rej = await page.evaluate(() => {
      const mk = (stack) => { const e = new Error("boom"); e.stack = stack; return e; };
      const fire = (reason) => window.dispatchEvent(new PromiseRejectionEvent("unhandledrejection", { promise: Promise.resolve(), reason }));
      const n0 = (window.SMErrors || []).length;
      fire(mk("TypeError: x\n    at https://static.cloudflareinsights.com/beacon.min.js:1:1"));
      fire(mk("Error: ext\n    at chrome-extension://abcd/inject.js:2:2"));
      const nForeign = (window.SMErrors || []).length;
      fire(mk("Error: ours\n    at " + location.origin + "/decoder.js:5:5"));
      fire("plain string rejection");   /* stackless = our own explicit rejects, kept */
      const nOurs = (window.SMErrors || []).length;
      return { foreignIgnored: nForeign === n0, oursKept: nOurs === n0 + 2 };
    });
    check("beacon: foreign promise rejections filtered, own-origin + stackless kept",
      rej.foreignIgnored && rej.oursKept);

    /* ---- 1f3. decodeOut ownership: a zodiac switch must NOT stomp decoder content
       with a stale person chart (audit 2026-07-09) ---- */
    const owner = await page.evaluate(async () => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      localStorage.setItem("sm_people", JSON.stringify([{ name: "Owney", y: 1990, mo: 3, d: 21, hh: 6, mm: 0, lat: 6.93, lon: 79.85, tz: 330, place: "Colombo" }]));
      window.onZodiacChange(); await nap(80);
      document.querySelector("#peopleList .fev").click(); await nap(120);      // person chart opens (owner=people)
      const chartShown = /Owney/.test(document.getElementById("decodeOut").textContent);
      window.SMDecode.ask("what does all this actually mean?"); await nap(120); // decoder takes the sheet (CHAT_OK=false -> preview card)
      const decoderShown = /full brain/.test(document.getElementById("decodeOut").textContent);
      window.onZodiacChange(); await nap(120);                                  // the old bug: this repainted Owney's chart
      const after = document.getElementById("decodeOut").textContent;
      document.getElementById("decodeOut").classList.remove("show");
      localStorage.removeItem("sm_people"); window.onZodiacChange();
      if (window.SM && SM.showToday) SM.showToday();   // release the dial from Owney's birth sky (later gates need the LIVE sky)
      return { chartShown, decoderShown, kept: /full brain/.test(after) && !/Owney's birth chart|Today for Owney/.test(after) };
    });
    check("sheet: zodiac switch keeps decoder content (no stale-chart stomp)",
      owner.chartShown && owner.decoderShown && owner.kept);

    /* ---- audit 2026-07-10 P1s, behavioral: (a) the auto-telemetry snapshot must not
       carry a chart's NAME; (b) deleting "me" purges sm_me + the cached mirrors. ---- */
    const p1s = await page.evaluate(async () => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const me = { name: "Privya", y: 1993, mo: 5, d: 6, hh: 7, mm: 0, lat: 6.93, lon: 79.85, tz: 330, place: "Colombo" };
      localStorage.setItem("sm_people", JSON.stringify([me]));
      window.onZodiacChange(); await nap(80);
      document.querySelector("#peopleList .fev").click(); await nap(200);       // chart on dial: label = "Birth chart · Privya"
      const snap = JSON.parse(window.SMState(false));
      const labelClean = snap.dial === "Birth chart" && JSON.stringify(snap).indexOf("Privya") < 0;
      // mark as me, then delete via the row control -> marker + mirrors must purge
      localStorage.setItem("sm_me", ["Privya", 1993, 5, 6, 7, 0, 693, 7985].join("|"));
      window.confirm = () => true;
      document.getElementById("decodeOut").classList.remove("show");
      if (window.SM && SM.showToday) SM.showToday();
      document.querySelector("#peopleList [data-del]").click(); await nap(250);
      const meGone = localStorage.getItem("sm_me") === null;
      /* FAIL CLOSED (audit 2026-07-22): this used to default cacheGone=true with a
         swallowed catch, so a broken Cache API check passed the privacy gate green */
      let cacheGone = false, cacheCheckBroken = false;
      try {
        const c = await caches.open("sm-store");
        cacheGone = !(await c.match("/sm/me")) && !(await c.match("/sm/push-notes"));
      } catch (e) { cacheCheckBroken = true; }
      localStorage.removeItem("sm_people"); window.onZodiacChange();
      return { labelClean, meGone, cacheGone, cacheCheckBroken };
    });
    check("privacy: auto snapshot has no chart name; deleting me purges marker + cached mirrors",
      p1s.labelClean && p1s.meGone && p1s.cacheGone && !p1s.cacheCheckBroken,
      p1s.cacheCheckBroken ? "Cache API check THREW" : "");

    /* ---- 1g. ambient sound: the toggle appears (Web Audio supported) and flips the
       generative engine on/off cleanly. Audio can't be heard headless, but the state
       machine + no-throw is what we're checking. ---- */
    const audio = await page.evaluate(async () => {
      const b = document.getElementById("audio");
      if (!b || !window.SMAudio) return { present: false };
      const visible = !b.hidden, before = window.SMAudio.isOn();
      b.click();
      const on = window.SMAudio.isOn(), pressed = b.getAttribute("aria-pressed") === "true", cls = b.classList.contains("on");
      b.click();
      const off = !window.SMAudio.isOn();
      return { present: true, visible, before, on, pressed, cls, off };
    });
    check("audio: ambient toggle shows + flips on/off cleanly (off by default)",
      !audio.present || (audio.visible && audio.before === false && audio.on && audio.pressed && audio.cls && audio.off));

    /* turning sound ON must start near-silent and swell (exponential fade-in — the
       instant-audible linear ramp was jarring, the owner 2026-07-09). Headless can't
       always run the clock, so assert the anti-jarring property: gain starts LOW. */
    const fade = await page.evaluate(async () => {
      const b = document.getElementById("audio");
      if (!b || !window.SMAudio) return { present: false };
      b.click();
      await new Promise((r) => setTimeout(r, 50));
      const early = window.SMAudio.gainForTest();
      b.click();
      return { present: true, early };
    });
    check("audio: sound fades in from silence (gain starts <0.02, not full volume)",
      !fade.present || fade.early < 0.02);

    /* ---- 1h. hero bar: the "Star Math" wordmark is always on screen (brands every
       screenshot), pills live in it, and Share renders a branded PNG of the sky. ---- */
    const hero = await page.evaluate(async () => {
      const bar = document.querySelector(".hero"), name = document.querySelector(".hero-name");
      const inBar = (id) => !!document.querySelector(".hero #" + id);
      let blob = null;
      try { blob = window.SMShare ? await window.SMShare.render() : null; } catch (e) {}
      return {
        bar: !!bar, name: name ? name.textContent.replace(/\s+/g, " ").trim() : "",
        pills: inBar("audio") && inBar("shareBtn") && inBar("fbFab"),
        noH1: !document.querySelector(".wrap h1"),
        png: !!blob && blob.type === "image/png" && blob.size > 1500
      };
    });
    check("hero: sticky bar, centred wordmark + pills, no in-content title",
      hero.bar && /Star Math/.test(hero.name) && hero.pills && hero.noH1);

    /* the bar must be FIXED (sticky silently fails on some Android engines under the
       body overflow guard — tester 2026-07-09), the content padded clear of it, and
       toggling Sound must not grow the pill into the wordmark. */
    const heroFixed = await page.evaluate(() => {
      const bar = document.querySelector(".hero");
      const fixed = getComputedStyle(bar).position === "fixed";
      const padded = parseFloat(getComputedStyle(document.body).paddingTop) >= bar.getBoundingClientRect().height - 2;
      const a = document.getElementById("audio");
      const w0 = a.getBoundingClientRect().width; a.click();
      const w1 = a.getBoundingClientRect().width;
      const name = document.querySelector(".hero-name").getBoundingClientRect();
      const side = document.querySelector(".hero-side").getBoundingClientRect();
      const clear = side.right <= name.left + 1;
      a.click();
      return { fixed, padded, stable: Math.abs(w1 - w0) < 2, clear };
    });
    check("hero: FIXED bar, body padded clear, Sound pill width stable + never overlaps the wordmark",
      heroFixed.fixed && heroFixed.padded && heroFixed.stable && heroFixed.clear);

    /* narrow viewports (S24 tester report 2026-07-10: display-zoom = 312 CSS px wide;
       the Share pill clipped to "Sh" against the wordmark). The hero scales fluidly
       via clamp(); assert the pills actually FIT (scrollWidth, not just rects) with
       sound ON, at the narrowest real Android width and a mid width. */
    for (const w of [312, 344]) {
      await page.setViewport({ width: w, height: 844, deviceScaleFactor: 2 });
      const fit = await page.evaluate(() => {
        window.SMAudio && !window.SMAudio.isOn() && window.SMAudio.toggle();   // widest state
        const side = document.querySelector(".hero-side"), r = document.querySelector(".hero-r");
        const name = document.querySelector(".hero-name").getBoundingClientRect();
        const ok = side.scrollWidth <= side.clientWidth + 1 && r.scrollWidth <= r.clientWidth + 1 &&
          side.getBoundingClientRect().right <= name.left + 0.5 &&
          document.documentElement.scrollWidth <= innerWidth;
        window.SMAudio && window.SMAudio.isOn() && window.SMAudio.toggle();
        return ok;
      });
      check("hero: pills fit + clear the wordmark at " + w + "px (no clipping)", fit);
    }
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
    check("share: renders a branded PNG of the current sky", hero.png);

    /* ---- date jump: type a date, the dial goes there (tester ask 2026-07-09) ---- */
    const jump = await page.evaluate(async () => {
      const j = document.getElementById("jump");
      if (!j) return { present: false };
      j.value = "2031-03-15"; j.dispatchEvent(new Event("change"));
      await new Promise((r) => setTimeout(r, 120));
      const jd = window.SM.getJD();
      const d = new Date((jd - 2440587.5) * 86400000);
      window.SM.setJD(window.SM.nowJD());   // back to now for later gates
      return { present: true, landed: d.getUTCFullYear() === 2031 && d.getUTCMonth() === 2 && d.getUTCDate() === 15 };
    });
    check("controls: date-jump lands the dial on the picked day", jump.present && jump.landed);

    /* ---- zodiac GLIDE integrity (audit 2026-07-22 P1): the 560ms switch
       animation is canvas-only. IMMEDIATELY after a switch (mid-glide) every
       model consumer must already read canonical selected-frame longitudes —
       the old code leaked the animated offset into dlon for the whole glide. ---- */
    const glide = await page.evaluate(async () => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const z = document.getElementById("zmode");
      const sunNow = () => window.SM.bodyAt("sun").dlon;
      z.value = "lahiri"; z.dispatchEvent(new Event("change"));
      await nap(700);                             /* settle in lahiri */
      const lah = sunNow();
      z.value = "tropical"; z.dispatchEvent(new Event("change"));
      const midTrop = sunNow();                   /* read MID-GLIDE, no wait */
      await nap(700);
      const trop = sunNow();
      let dMid = Math.abs(midTrop - trop); if (dMid > 180) dMid = 360 - dMid;
      let dSys = Math.abs(trop - lah); if (dSys > 180) dSys = 360 - dSys;
      return { dMid, dSys };
    });
    check("zodiac glide: dlon is canonical mid-glide (animation stays on the canvas)",
      glide.dMid < 1e-9 && glide.dSys > 20, "midDelta=" + glide.dMid.toFixed(6) + " sysDelta=" + glide.dSys.toFixed(1));

    /* a chart OPENED during the glide must store canonical positions: the old
       buildOverlay froze the transitional longitude into the overlay forever */
    const glideChart = await page.evaluate(async (P) => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      localStorage.setItem("sm_people", JSON.stringify([P]));
      window.onZodiacChange(); await nap(120);
      const z = document.getElementById("zmode");
      z.value = "lahiri"; z.dispatchEvent(new Event("change"));   /* start a ~24° glide */
      document.querySelector("#peopleList .fev").click();          /* open MID-GLIDE */
      await nap(700);                                              /* glide over */
      const sunOf = (ov) => ov.bodies.filter((b) => b.key === "sun")[0].dlon;
      const midOpened = sunOf(window.SM.overlayForTest());
      window.SM.showToday();
      document.querySelector("#peopleList .fev").click(); await nap(150);   /* fresh overlay at rest */
      const rested = sunOf(window.SM.overlayForTest());
      let d = Math.abs(midOpened - rested); if (d > 180) d = 360 - d;
      window.SM.showToday();
      localStorage.removeItem("sm_people"); localStorage.removeItem("sm_me"); window.onZodiacChange();
      z.value = "tropical"; z.dispatchEvent(new Event("change")); await nap(700);
      return { d };
    }, ALEX);
    check("zodiac glide: chart opened MID-GLIDE stores canonical positions", glideChart.d < 1e-9, "delta=" + glideChart.d);

    /* ---- cross-tab EDIT guard (audit 2026-07-22 P1): an edit committed after
       another tab deleted a DIFFERENT person must hit the same record by id —
       the old positional editIx silently overwrote a neighbour. ---- */
    const xtab = await page.evaluate(async (pair) => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      localStorage.setItem("sm_people", JSON.stringify(pair));
      window.onZodiacChange(); await nap(120);
      const rows = document.querySelectorAll("#peopleList .fev");
      rows[1].click(); await nap(200);                             /* open Sam */
      document.querySelector("#decodeOut [data-act='edit-person']").click(); await nap(80);
      /* "another tab" deletes Alex — direct storage write (the storage event
         doesn't fire same-page, so this exercises the id re-resolve at commit) */
      const cur = JSON.parse(localStorage.getItem("sm_people"));
      localStorage.setItem("sm_people", JSON.stringify(cur.filter((p) => p.name !== "Alex")));
      const form = document.getElementById("peopleForm");
      form.elements.pname.value = "Sam Edited";
      form.dispatchEvent(new Event("submit", { cancelable: true })); await nap(200);
      const out = JSON.parse(localStorage.getItem("sm_people"));
      const ok = out.length === 1 && out[0].name === "Sam Edited" && out[0].y === pair[1].y;
      window.SM.showToday();
      localStorage.removeItem("sm_people"); localStorage.removeItem("sm_me"); window.onZodiacChange(); await nap(80);
      return { ok, names: JSON.stringify(out.map((p) => p.name + "/" + p.y)) };
    }, [ALEX, SAM]);
    check("people: edit after a cross-tab delete resolves by ID, never overwrites a neighbour", xtab.ok, xtab.names);

    /* ---- the row ✕ must be cancellable (2026-08-03). It used to delete
       INSTANTLY while the chart-view delete asked first: the same irreversible
       action held to two standards, on a ~30px target one gap from the share
       ↗. A tester lost their charts and did not believe they deleted anything. ---- */
    const delCancel = await page.evaluate(async (pair) => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const realConfirm = window.confirm;
      localStorage.setItem("sm_people", JSON.stringify(pair));
      window.onZodiacChange(); await nap(120);
      window.confirm = () => false;                       /* the mis-tap: they back out */
      document.querySelector("#peopleList [data-del]").click(); await nap(200);
      const survived = window.SMPeople.count() === 2;
      window.confirm = () => true;                        /* now they mean it */
      document.querySelector("#peopleList [data-del]").click(); await nap(200);
      const deleted = window.SMPeople.count() === 1;
      window.confirm = realConfirm;
      localStorage.removeItem("sm_people"); localStorage.removeItem("sm_me");
      window.onZodiacChange(); await nap(80);
      if (window.SM && SM.showToday) SM.showToday();
      return { survived, deleted };
    }, [ALEX, SAM]);
    check("people: cancelling the row ✕ keeps the chart (it used to delete instantly, no prompt)",
      delCancel.survived && delCancel.deleted, JSON.stringify(delCancel));

    /* ---- backup round-trip (2026-08-03): the ONLY defence against a browser
       data-clear taking every saved chart. Exercised for real — export, wipe as
       a clear would, restore — plus the two properties that matter most: a
       restore MERGES (it must never overwrite charts that survived), and it
       refuses junk instead of half-importing it. ---- */
    const bk = await page.evaluate(async (pair) => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      /* marking "me" auto-suggests a theme for their sun-sign element, which
         would leak a changed theme into every later gate. Pose as a user who
         already picked one (that path is a no-op), then put it back. */
      const hadUserSet = localStorage.getItem("sm_theme_userset");
      localStorage.setItem("sm_theme_userset", "1");
      localStorage.setItem("sm_people", JSON.stringify(pair));
      window.onZodiacChange(); await nap(100);
      /* mark the first one as "me" the way the app does, so the marker is real */
      document.querySelectorAll("#peopleList .fev")[0].click(); await nap(150);
      const setMe = document.querySelector("#decodeOut [data-act='set-me']");
      if (setMe) { setMe.click(); await nap(120); }
      const meSig = localStorage.getItem("sm_me");
      const dump = window.SMPeople.exportAll();
      const exported = dump.people.length === 2 && dump.me === meSig && dump.v === 1;

      /* a data-clear: charts AND the marker gone, exactly what the tester hit */
      localStorage.removeItem("sm_people"); localStorage.removeItem("sm_me");
      window.onZodiacChange(); await nap(80);
      const wiped = window.SMPeople.count() === 0;

      const r1 = window.SMPeople.importAll(JSON.parse(JSON.stringify(dump)));
      await nap(120);
      const restored = r1 && r1.added === 2 && r1.meRestored && window.SMPeople.count() === 2 &&
        localStorage.getItem("sm_me") === meSig;

      /* re-restoring the SAME file must add nothing and destroy nothing */
      const r2 = window.SMPeople.importAll(JSON.parse(JSON.stringify(dump)));
      const idempotent = r2 && r2.added === 0 && r2.duplicate === 2 && window.SMPeople.count() === 2;

      /* merge, not replace: a backup holding only ONE person must leave the
         other one standing (an overwrite here would re-create the exact data
         loss this feature exists to fix) */
      const partial = { v: 1, app: "star-math", people: [pair[0]], me: "" };
      const r3 = window.SMPeople.importAll(partial);
      const merged = r3 && r3.added === 0 && window.SMPeople.count() === 2;

      /* junk is refused outright, never half-applied */
      const bad = window.SMPeople.importAll({ hello: "world" }) === null &&
        window.SMPeople.importAll(null) === null && window.SMPeople.count() === 2;

      localStorage.removeItem("sm_people"); localStorage.removeItem("sm_me");
      if (hadUserSet === null) localStorage.removeItem("sm_theme_userset");
      else localStorage.setItem("sm_theme_userset", hadUserSet);
      window.onZodiacChange(); await nap(80);
      if (window.SM && SM.showToday) SM.showToday();
      return { exported, wiped, restored, idempotent, merged, bad };
    }, [ALEX, SAM]);
    check("backup: export survives a full data-clear and restores charts + the 'me' marker",
      bk.exported && bk.wiped && bk.restored, JSON.stringify(bk));
    check("backup: restore MERGES (re-import adds nothing, a partial file never drops a survivor)",
      bk.idempotent && bk.merged, JSON.stringify(bk));
    check("backup: a file that isn't ours is refused whole, never half-imported", bk.bad);

    /* ---- share captions WHAT the dial shows: birth chart = named, not 'the real sky' ---- */
    const shareCap = await page.evaluate(async () => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      localStorage.setItem("sm_people", JSON.stringify([{ name: "Capra", y: 1991, mo: 4, d: 2, hh: 8, mm: 0, lat: 6.93, lon: 79.85, tz: 330, place: "Colombo" }]));
      window.onZodiacChange(); await nap(80);
      document.querySelector("#peopleList .fev").click(); await nap(150);   // chart on dial (frozen)
      const view = window.SM.dialView();
      const blob = await window.SMShare.render();                            // must not throw while frozen
      document.getElementById("decodeOut").classList.remove("show");
      localStorage.removeItem("sm_people"); window.onZodiacChange();
      if (window.SM && SM.showToday) SM.showToday();
      const viewAfter = window.SM.dialView();
      return { named: view && view.name === "Capra" && !view.transit, png: !!blob && blob.size > 1500, released: viewAfter === null };
    });
    check("share: dial view exposes the shown chart (named) + renders while frozen + releases",
      shareCap.named && shareCap.png && shareCap.released);

    /* ---- 2. lore math vs hand values ---- */
    const math = await page.evaluate(() => {
      const L = window.SMLore;
      const asp = (function () {
        const f = { key: "pluto", en: "Pluto", lon: 10 };
        return L.aspectsFrom(f, [{ key: "mars", en: "Mars", lon: 190 }, { key: "venus", en: "Venus", lon: 70 }], 3)
          .map((x) => x.asp[2] + "@" + x.o.key).join(",");
      })();
      return {
        nav: L.navamsaIndex(30.0) === 9 && L.navamsaIndex(0.0) === 0,
        deg: L.degreeTheory(128).signIx === 8,
        edge: L.anaretic(29.4) === true && L.freshDegree(0.3) === true,
        av: L.avastha(3).name === "infant" && L.avastha(33).name === "dead" && L.avastha(15).name === "adult",
        /* 28.5=Aries 28.5 (late fire, out) · 121=Leo 1 (early fire, in) · 115=Cancer 25
           (water, before the knot) · 117.1=Cancer 27.1 (inside the last 3°20') ·
           237=Scorpio 27 (in) · 207=Libra 27 (air sign, never gandanta) */
        gand: L.gandanta(28.5) === false && L.gandanta(121) === true && L.gandanta(115) === false &&
          L.gandanta(117.1) === true && L.gandanta(237) === true && L.gandanta(207) === false,
        asp
      };
    });
    check("lore: navamsa D9 anchors", math.nav);
    check("lore: degree theory + anaretic + fresh", math.deg && math.edge);
    check("lore: avastha odd/even reversal", math.av);
    check("lore: gandanta water->fire knots only", math.gand);
    check("lore: aspect detect (opposition + sextile)", math.asp === "opposition@mars,sextile@venus", math.asp);

    /* ---- 2b. the P1 regression: latitudes must reach the runtime (audit 2026-07-07).
       Without lats, latAt() returns 0 for everything and every "real gap in the
       sky" silently equals the dial gap — overstating rarity. ---- */
    const lat = await page.evaluate(() => {
      const SM = window.SM, jd = SM.nowJD();
      const someLat = ["moon", "venus", "mercury", "pluto"].map((k) => Math.abs(SM.latAt(k, jd)));
      const moonRange = Math.max(...[0, 7, 14, 21].map((d) => Math.abs(SM.latAt("moon", jd + d))));
      return { anyNonZero: someLat.some((v) => v > 0.01), moonPlausible: moonRange > 0.5 && moonRange < 5.4 };
    });
    check("rarity: latAt() wired (lats reach runtime)", lat.anyNonZero);
    check("rarity: moon latitude in plausible range", lat.moonPlausible);
    const card = await page.evaluate(() => {
      // decoder pair card end-to-end: dial gap vs REAL sky gap must diverge
      // for a lat-separated pair at some point in the window
      const SM = window.SM, C = window.SMCore;
      for (let jd = SM.window.jd0 + 2; jd < SM.window.jd1; jd += 1) {
        const m = SM.bodyAt("moon", jd), v = SM.bodyAt("venus", jd);
        const dial = C.angGap(m.lon, v.lon);
        const sky = C.angSep(m.lon, SM.latAt("moon", jd), v.lon, SM.latAt("venus", jd));
        if (dial < 3 && Math.abs(sky - dial) > 0.5) return { found: true, dial, sky };
      }
      return { found: false };
    });
    check("rarity: true sky gap diverges from dial gap (3D not lon-only)", card.found,
      card.found ? "dial=" + card.dial.toFixed(2) + " sky=" + card.sky.toFixed(2) : "no divergent pass found");

    /* ---- 2c. shipped data-table sanity (a bad regeneration must not ship) ---- */
    const tables = await page.evaluate(() => {
      const A = window.AYAN, R = window.RARITY, S = window.SKY;
      const ay26 = A.vals[2026 - A.y0];
      const spanOk = R.span_yr > 2900 && R.span_yr < 3100;
      // ret_yr must be span/count for the loosest threshold with full coverage,
      // and never below the headline frequency
      const mv = R.pairs["mercury-venus"];
      const js = R.pairs["jupiter-saturn"];
      return {
        ayanamsa: ay26 > 24.20 && ay26 < 24.25,
        span: spanOk,
        retMonotone: Object.values(R.pairs).every((p) =>
          p.ret_yr.every((r, i) => r == null || i === 0 || p.ret_yr[i - 1] == null || r >= p.ret_yr[i - 1])),
        retNotBelowFreq: mv.ret_yr[0] >= mv.freq_yr && js.ret_yr[0] >= js.freq_yr,
        skyWindow: S.jd1 - S.jd0 > 2000
      };
    });
    check("tables: ayanamsa 2026 = true Lahiri (~24.22)", tables.ayanamsa);
    check("tables: rarity span ~3000yr + ret_yr monotone + >= freq", tables.span && tables.retMonotone && tables.retNotBelowFreq);
    check("tables: sky window covers 2000+ days", tables.skyWindow);
    /* the wide dial (2026-07-08): full ~1900-2100, finite positions at BOTH
       edges + mid, and the Moon still tight (interp verified <1' vs Swiss) */
    const wide = await page.evaluate(() => {
      const SM = window.SM, S = window.SKY, yr = (jd) => new Date((jd - 2440587.5) * 86400000).getUTCFullYear();
      const at = (jd) => ["moon", "saturn", "pluto", "chiron"].every((k) => { const b = SM.bodyAt(k, jd); return b && isFinite(b.lon) && isFinite(b.dlon); });
      return { y0: yr(S.jd0), y1: yr(S.jd1),
        edges: at(S.jd0 + 1) && at(S.jd1 - 1) && at((S.jd0 + S.jd1) / 2),
        span: (S.jd1 - S.jd0) / 365.25 };
    });
    check("dial: window ~1900-2100, finite at both edges", wide.y0 <= 1905 && wide.y1 >= 2095 && wide.edges, wide.y0 + "-" + wide.y1 + " (" + Math.round(wide.span) + "yr)");

    /* ---- 3. live-sky tap sheet (find a JD with a tight pair so aspects show) ---- */
    const found = await page.evaluate(() => {
      const SM = window.SM, L = window.SMLore, w = SM.window;
      for (let jd = w.jd0 + 5; jd < w.jd1; jd += 2) {
        const sky = SM.skyAt(jd);
        for (const b of sky) {
          const pts = sky.map((q) => ({ key: q.key, en: q.en, lon: q.dlon }));
          if (L.aspectsFrom({ key: b.key, en: b.en, lon: b.dlon }, pts, 3).length) { SM.setJD(jd); return b.key; }
        }
      }
      return null;
    });
    await sleep(250);
    await page.evaluate((k) => document.querySelector("#tbody tr[data-k='" + k + "']").click(), found);
    await sleep(350);
    const live = await page.evaluate(() => {
      const h = document.getElementById("trayText").innerHTML;
      /* stacking regression (2026-07-07): the scrim must dim the PAGE, not the
         open sheet. If the sheet is trapped under the scrim (the .wrap
         stacking-context bug), elementFromPoint at its centre returns the
         scrim instead of the sheet. */
      const tray = document.getElementById("tray"), r = tray.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(40, r.height / 2));
      return { shown: tray.classList.contains("show"),
        sits: /Where it sits/.test(h), nav: /Navamsa \(D9\)/.test(h),
        touching: /What it's touching right now/.test(h),
        rows: (h.match(/class=.arow./g) || []).length, twoSided: /For <b>/.test(h),
        aboveScrim: !!top && tray.contains(top),
        scrimOn: document.getElementById("scrim").classList.contains("on"),
        topEl: top ? (top.id || top.className || top.tagName) : "none" };
    });
    check("live tap: sheet opens and stays open", live.shown);
    check("live tap: scrim dims page, NOT the open sheet", live.scrimOn && live.aboveScrim, "top=" + live.topEl);

    /* ---- 3a. body portrait art (2026-08-11): every body sheet leads with its
       image-2 portrait, and the webp must actually LOAD (a broken src would
       render an ugly broken-image box at the top of every sheet). ---- */
    {
      let art = null;
      for (let i = 0; i < 12 && !(art && art.ok); i++) {   /* lazy img: poll to 3s */
        await sleep(250);
        art = await page.evaluate((k) => {
          const img = document.querySelector("#trayText .tray-art");
          return img ? { src: img.getAttribute("src") || "",
            ok: img.complete && img.naturalWidth > 0, key: k } : null;
        }, found);
      }
      check("body sheet: portrait present, right file, and the webp really loads",
        !!art && art.src === "img/planets/" + found + ".webp" && art.ok,
        art ? art.src + " ok=" + art.ok : "no .tray-art");
    }

    check("live tap: Where-it-sits + navamsa + touching sections", live.sits && live.nav && live.touching);
    const nakInfo = await page.evaluate(() => {
      const h = document.getElementById("trayText").innerHTML;
      return { hasNak: /deity/.test(h) && /ruled by/.test(h), dataLoaded: Array.isArray(window.NAK_DATA) && window.NAK_DATA.length === 27 };
    });
    check("live tap: verified nakshatra detail (deity/ruler/star) shown", nakInfo.hasNak && nakInfo.dataLoaded);
    check("live tap: aspect rows with two-sided reads", live.rows > 0 && live.twoSided, "rows=" + live.rows);
    /* with that sheet still open, switching zodiac must refresh its quoted
       position (was stale until re-tapped — audit P4) */
    const zsw = await page.evaluate(() => {
      const before = document.getElementById("trayText").innerHTML.match(/Where it sits[\s\S]*?<b>([^<]+)<\/b>/);
      const z = document.getElementById("zmode");
      const wasTropical = z.value === "tropical";
      z.value = wasTropical ? "lahiri" : "tropical";
      z.dispatchEvent(new Event("change"));
      return { before: before ? before[1] : "", was: z.value };
    });
    await sleep(250);
    const zafter = await page.evaluate(() => {
      const m = document.getElementById("trayText").innerHTML.match(/Where it sits[\s\S]*?<b>([^<]+)<\/b>/);
      const open = document.getElementById("tray").classList.contains("show");
      return { after: m ? m[1] : "", open };
    });
    check("zodiac switch refreshes the open sheet (no stale frame)", zafter.open && zafter.after && zafter.after !== zsw.before, zsw.before + " -> " + zafter.after);

    /* ---- 3c. sign + Earth sheets carry art too (tester 2026-08-11: "Earth and
       Pisces have no image like the rest"). Signs rotate with the zodiac, so
       sweep the outer band until a sign sheet opens; Earth is the fixed centre. ---- */
    {
      const sweep = await page.evaluate(() => {
        const cv = document.getElementById("map"), b = cv.getBoundingClientRect();
        const clickAt = (fx, fy) => cv.dispatchEvent(new MouseEvent("click",
          { bubbles: true, clientX: b.left + b.width * fx, clientY: b.top + b.height * fy }));
        const artIn = () => {
          const i = document.querySelector("#trayText .tray-art");
          return i ? i.getAttribute("src") : null;
        };
        let sign = null;
        outer: for (const f of [0.44, 0.41, 0.47]) {          /* band radius fractions */
          for (let a = 0; a < 360; a += 15) {
            const r = a * Math.PI / 180;
            clickAt(0.5 + f * Math.cos(r), 0.5 + f * Math.sin(r));
            const t = document.getElementById("trayTitle").textContent;
            const m = t.match(/^(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)/);
            if (m && document.getElementById("tray").classList.contains("show")) {
              sign = { name: m[1].toLowerCase(), src: artIn() }; break outer;
            }
          }
        }
        window.closeTray();
        clickAt(0.5, 0.5);                                    /* Earth at the hub */
        const earth = { shown: document.getElementById("tray").classList.contains("show"), src: artIn() };
        window.closeTray();
        return { sign, earth };
      });
      check("sign sheet: opens with its constellation art",
        !!sweep.sign && sweep.sign.src === "img/signs/" + sweep.sign.name + ".webp",
        JSON.stringify(sweep.sign));
      check("Earth sheet: opens with the earth art",
        sweep.earth.shown && sweep.earth.src === "img/planets/earth.webp",
        JSON.stringify(sweep.earth));
    }

    /* CONSISTENCY (domain expert 2026-07-08: no mixed methods). The WHOLE chart now
       follows the selected system: a planet's sign, nakshatra AND navamsa all move
       together across tropical/lahiri/kp. (Was: nakshatra/navamsa pinned to Lahiri
       while the sign followed the mode — the expert flagged that as inaccurate.) */
    const consist = await page.evaluate(async () => {
      function readMoon() {
        const tr = document.querySelector("#tbody tr[data-k='moon']"); tr.click();
        const h = document.getElementById("trayText").innerHTML;
        const sign = (h.match(/Where it sits[\s\S]*?<b>[^<]*?([A-Z][a-z]+) \(/) || [])[1];
        const nak = (h.match(/nakshatra <b>([A-Za-z.]+)/) || [])[1];
        const nav = (h.match(/Navamsa \(D9\) sign <b>([A-Za-z]+)/) || [])[1];
        window.closeTray();
        return { sign, nak, nav };
      }
      function setMode(m) { const z = document.getElementById("zmode"); z.value = m; z.dispatchEvent(new Event("change")); }
      const out = {};
      for (const m of ["tropical", "lahiri", "kp"]) { setMode(m); await new Promise((r) => setTimeout(r, 700)); out[m] = readMoon(); }
      setMode("tropical");
      return out;
    });
    check("consistency: sign follows the selected mode (tropical != lahiri)",
      consist.tropical.sign && consist.lahiri.sign && consist.tropical.sign !== consist.lahiri.sign,
      consist.tropical.sign + " vs " + consist.lahiri.sign);
    check("consistency: nakshatra FOLLOWS the mode now (tropical != lahiri, no mixed methods)",
      consist.tropical.nak && consist.lahiri.nak && consist.tropical.nak !== consist.lahiri.nak,
      consist.tropical.nak + " vs " + consist.lahiri.nak);
    check("consistency: navamsa (D9) FOLLOWS the mode too (tropical != lahiri)",
      consist.tropical.nav && consist.lahiri.nav && consist.tropical.nav !== consist.lahiri.nav,
      consist.tropical.nav + " vs " + consist.lahiri.nav);
    await page.evaluate(() => window.closeTray());
    /* LITHA RULE (domain expert 2026-08-06): the almanac layer is ALWAYS sidereal —
       the litha is a published artifact, not the person's chart — so the Today
       card's panchanga (yoga + star) must NOT move when the zodiac dropdown
       changes, while the chart layer (the Moon line's nakshatra) still follows
       the selection. This REVERSES the 2026-07-08 gate that stood here, which
       asserted yoga follows the frame: that earlier ruling was about mixing
       ayanamsas inside ONE chart. Two frames, both on purpose — do not "re-fix"
       either direction. See docs/SPRINT-NEKATH.md OQ1/OQ1b. */
    const litha = await page.evaluate(async () => {
      const card = () => document.getElementById("today");
      const read = () => {
        const t = card().textContent;   /* textContent: gloss spans wrap terms */
        return {
          yoga: (t.match(/yoga (\w+)/) || [])[1],
          star: (t.match(/star ([A-Z][\w.]+)/) || [])[1],
          moonNak: (t.match(/, in ([A-Z][\w.]+) p\d/) || [])[1],
        };
      };
      /* wait for the card to ACTUALLY re-render (innerHTML changes) rather than
         a fixed sleep, so the read never catches the stale frame */
      async function switchAndRead(m) {
        const before = card().innerHTML;
        const z = document.getElementById("zmode"); z.value = m; z.dispatchEvent(new Event("change"));
        for (let i = 0; i < 60 && card().innerHTML === before; i++) await new Promise((r) => setTimeout(r, 100));
        await new Promise((r) => setTimeout(r, 150));   // let the re-render settle
        return read();
      }
      const l = await switchAndRead("lahiri");     // default is tropical -> guaranteed re-render
      const t = await switchAndRead("tropical");   // lahiri -> tropical -> guaranteed re-render
      return { t, l };
    });
    check("litha: almanac panchanga is frame-INVARIANT (always sidereal — domain expert 2026-08-06)",
      !!litha.t.yoga && litha.t.yoga === litha.l.yoga && !!litha.t.star && litha.t.star === litha.l.star,
      "yoga " + litha.t.yoga + "/" + litha.l.yoga + ", star " + litha.t.star + "/" + litha.l.star);
    check("litha: chart layer still follows the selection (Moon-line nakshatra moves)",
      !!litha.t.moonNak && !!litha.l.moonNak && litha.t.moonNak !== litha.l.moonNak,
      litha.t.moonNak + " vs " + litha.l.moonNak);

    /* ---- sprint T0: the text panels follow the DIAL's date. Every panel was
       hardcoded to nowJD, so a date-jump moved the dots but every word still
       described today (the almanac line included). ---- */
    const thread = await page.evaluate(async () => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const today = () => document.getElementById("today").textContent;
      const meText = () => document.getElementById("meToday").textContent;
      window.SM.setJD(window.SM.nowJD() + 90);
      await nap(700);                                /* sm:time throttle is ≤400ms + render */
      const parked = today(), me = meText();
      window.SM.setJD(window.SM.nowJD());
      await nap(700);
      const back = today();
      return {
        marker: /Dial parked on/.test(parked),
        lineups: /Line-ups that day/.test(parked),
        /* me-card: only assert when a profile exists at this point in the suite */
        meOk: /Add my chart/.test(me) ? true : /Reading the dial's date/.test(me),
        backToday: !/Dial parked on/.test(back) && /Line-ups today/.test(back),
      };
    });
    check("T0: Today card follows the dial's date (parked marker + dated line-ups)",
      thread.marker && thread.lineups, JSON.stringify(thread));
    check("T0: me-today follows the dial's date, and Now returns every panel to today",
      thread.meOk && thread.backToday, JSON.stringify(thread));

    /* ---- Second-pick bug (expert report 2026-08-06): pick a date, move time
       on (play/Now), pick the SAME date again — with only a change listener and
       a value-keeping input, no event ever fired. The field is now a self-
       clearing trigger; a same-date re-pick must jump again. ---- */
    const repick = await page.evaluate(async () => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const j = document.getElementById("jump");
      const target = "2029-09-09";
      j.value = target; j.dispatchEvent(new Event("change"));
      await nap(120);
      const jd1 = window.SM.getJD();
      const d1 = new Date((jd1 - 2440587.5) * 86400000);
      const first = d1.getUTCFullYear() === 2029 && d1.getUTCMonth() === 8 && d1.getUTCDate() === 9;
      await nap(600);                                /* the trigger self-clears (~400ms) */
      const cleared = j.value === "";
      window.SM.setJD(window.SM.nowJD());            /* time moves on (then play is pressed) */
      await nap(60);
      j.value = target; j.dispatchEvent(new Event("input"));   /* SAME date — mobile fires input */
      await nap(120);
      const second = Math.abs(window.SM.getJD() - jd1) < 0.01;
      window.SM.setJD(window.SM.nowJD());            /* reset for later gates */
      await nap(700);
      return { first, cleared, second };
    });
    check("controls: re-picking the SAME date jumps again (expert-reported bug 2026-08-06)",
      repick.first && repick.cleared && repick.second, JSON.stringify(repick));

    /* ---- sprint T2: nekath daily windows + horas (kb/seed/nekath-muhurta.md §9).
       Pure math in web/nekath.js; the sunrise layer under it is Swiss-gated in
       engine/validate.py. ---- */
    const nek = await page.evaluate(() => {
      const N = window.NEKATH;
      if (!N || !N.badWindows || !N.horas) return { present: false };
      const EPS = 1e-6;                                  /* ~0.09s in jd */
      const DAY_LORD = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn"];
      /* 1. the seed note's worked example: Colombo Sat 2026-07-04, rahu kalam
         09:07–10:41 (drikpanchang). Tolerance 3 min per side. */
      const jd0 = Date.UTC(2026, 6, 4, 6, 30) / 86400000 + 2440587.5;
      const w0 = N.badWindows(jd0, 6.93, 79.85, 330);
      const rahu = w0.windows.filter((x) => x.key === "rahu")[0];
      const mins = (s) => +s.slice(0, 2) * 60 + +s.slice(3, 5);
      const worked = w0.weekday === 6 && rahu &&
        Math.abs(mins(rahu.startLocal) - (9 * 60 + 7)) <= 3 &&
        Math.abs(mins(rahu.endLocal) - (10 * 60 + 41)) <= 3;
      /* 2+3. across 7 consecutive days × two places (Colombo; London with a
         negative longitude): segments sized rise→set ÷ 8 and anchored to their
         table slot, the three windows pairwise disjoint, rahu strong only on
         Sun/Tue/Fri; horas: exactly 24, first ruled by the weekday lord,
         contiguous, ending at the NEXT sunrise, 12 day + 12 night, and the
         Moon's subha tag follows the waxing flag. */
      let tiling = true, strongOk = true, horaOk = true, moonFlip = true;
      const places = [[6.93, 79.85, 330], [51.51, -0.13, 60]];
      for (const [lat, lon, tz] of places) {
        for (let d = 0; d < 7; d++) {
          const jd = jd0 + d;
          const w = N.badWindows(jd, lat, lon, tz);
          const segLen = (w.sunset - w.sunrise) / 8;
          for (const x of w.windows) {
            if (Math.abs((x.end - x.start) - segLen) > EPS) tiling = false;
            if (Math.abs(x.start - (w.sunrise + (x.segment - 1) * segLen)) > EPS) tiling = false;
          }
          for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
            const A = w.windows[a], B = w.windows[b];
            if (A.start < B.end - EPS && B.start < A.end - EPS) tiling = false;   /* overlap */
          }
          const r = w.windows.filter((x) => x.key === "rahu")[0];
          if (r.strong !== [0, 2, 5].includes(w.weekday)) strongOk = false;
          /* independent transcription of the seed §9.1/§9.2 tables — pins ALL
             7 weekdays, not just the worked example's Saturday */
          const TABLE = { rahu: [8, 2, 7, 5, 6, 4, 3], yamaganda: [5, 4, 3, 2, 1, 7, 6], gulika: [7, 6, 5, 4, 3, 2, 1] };
          for (const x of w.windows) if (x.segment !== TABLE[x.key][w.weekday]) tiling = false;
          const h = N.horas(jd, lat, lon, tz, true);
          if (h.length !== 24) horaOk = false;
          else {
            if (h[0].ruler !== DAY_LORD[w.weekday]) horaOk = false;
            if (Math.abs(h[0].start - w.sunrise) > EPS) horaOk = false;
            for (let i = 1; i < 24; i++) if (Math.abs(h[i].start - h[i - 1].end) > EPS) horaOk = false;
            if (h.filter((x) => x.day).length !== 12) horaOk = false;
            const nextRise = N.badWindows(jd + 1, lat, lon, tz).sunrise;
            if (Math.abs(h[23].end - nextRise) > EPS) horaOk = false;
            const wax = h.filter((x) => x.ruler === "moon")[0];
            const wan = N.horas(jd, lat, lon, tz, false).filter((x) => x.ruler === "moon")[0];
            if (wax && wan && !(wax.subha === true && wan.subha === false)) moonFlip = false;
          }
        }
      }
      return { present: true, worked, tiling, strongOk, horaOk, moonFlip,
        detail: "rahu " + rahu.startLocal + "-" + rahu.endLocal };
    });
    check("nekath: Colombo Sat 2026-07-04 rahu kalam matches the published 09:07-10:41 (±3 min)",
      nek.present && nek.worked, nek.detail);
    check("nekath: windows tile rise→set ÷8 on their table slots, pairwise disjoint (7 days × 2 places)",
      nek.present && nek.tiling && nek.strongOk);
    check("nekath: 24 horas, day-lord first, contiguous to next sunrise, Moon subha follows paksha",
      nek.present && nek.horaOk && nek.moonFlip);

    /* ---- sprint T3: scoreDay — a lean with reasons (D1: suggestion, never a
       verdict). Fixed Colombo days probed 2026-08-06; the ephemeris is
       deterministic so these are stable forever. Mutating the category table
       or a penalty flips them — that is the point. ---- */
    const score = await page.evaluate(() => {
      const N = window.NEKATH;
      if (!N || !N.scoreDay) return { present: false };
      const jdOf = (y, mo, d) => Date.UTC(y, mo - 1, d, 6, 30) / 86400000 + 2440587.5;  /* Colombo local noon */
      const C = [6.93, 79.85, 330];
      const txt = (s) => s.reasons.map((r) => r.text).join(" | ");
      /* 2026-09-21: U.Ashadha (sthira) + purna tithi → favoured for marriage */
      const fav = N.scoreDay(jdOf(2026, 9, 21), ...C, "marriage");
      const fav2 = N.scoreDay(jdOf(2026, 9, 21), ...C, "marriage");
      /* 2026-09-15: rikta tithi + Vishti karana → avoided */
      const avo = N.scoreDay(jdOf(2026, 9, 15), ...C, "marriage");
      /* 2026-09-16: no strong signal either way → mixed, not forced */
      const mix = N.scoreDay(jdOf(2026, 9, 16), ...C, "marriage");
      /* transit influence on the mixed day: malefic pressure sinks it,
         benefic flow lifts it, and the reasons say so in the app's voice */
      const mal = N.scoreDay(jdOf(2026, 9, 16), ...C, "marriage", [
        { t: { key: "saturn", en: "Saturn" }, n: { key: "moon", en: "Moon" }, asp: [90], orb: 1 },
        { t: { key: "mars", en: "Mars" }, n: { key: "sun", en: "Sun" }, asp: [180], orb: 2 },
      ]);
      const ben = N.scoreDay(jdOf(2026, 9, 16), ...C, "marriage", [
        { t: { key: "jupiter", en: "Jupiter" }, n: { key: "moon", en: "Moon" }, asp: [120], orb: 1 },
        { t: { key: "venus", en: "Venus" }, n: { key: "venus", en: "Venus" }, asp: [60], orb: 2 },
      ]);
      /* honest gap: naming has no sourced category — reason says the lists
         don't name one, rather than inventing a favoured star-type */
      const gap = N.scoreDay(jdOf(2026, 9, 21), ...C, "naming");
      return {
        present: true,
        favOk: fav.lean === "favoured" && /fixed \(sthira\)/.test(txt(fav)),
        deterministic: JSON.stringify(fav) === JSON.stringify(fav2),
        avoOk: avo.lean === "avoided" && /rikta/.test(txt(avo)) && /Vishti/.test(txt(avo)),
        mixOk: mix.lean === "mixed",
        malOk: mal.lean === "avoided" && /pushing hard against/.test(txt(mal)),
        benOk: ben.lean === "favoured" && /flowing smoothly|easy angle/.test(txt(ben)),
        gapOk: /don't name a favoured star-type/.test(txt(gap)),
        windowsOk: fav.windows.length === 3,
        detail: fav.lean + "/" + avo.lean + "/" + mix.lean + "→" + mal.lean + "/" + ben.lean,
      };
    });
    check("scoreDay: sourced category+tithi produce favoured/avoided/mixed on fixed days, deterministically",
      score.present && score.favOk && score.avoOk && score.mixOk && score.deterministic, score.detail);
    check("scoreDay: transits swing a mixed day both ways (capped) and speak in the app's voice",
      score.present && score.malOk && score.benOk, score.detail);
    check("scoreDay: uncovered activities say the gap honestly; windows ride along",
      score.present && score.gapOk && score.windowsOk);

    /* ---- sprint T4: the Check-a-date panel. The engine is gated above; these
       gates prove the PLUMBING — the picked place's lat/lon/tz reach the
       engine, so a traveller sees the destination's clock (D2), and changing
       ONLY the place moves the windows. ---- */
    const panel = await page.evaluate(async (A) => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const $ = (id) => document.getElementById(id);
      if (!$("checkcard") || !$("checkGo")) return { present: false };
      /* the suite cleans sm_people after every people gate — seed our own */
      const prior = localStorage.getItem("sm_people");
      localStorage.setItem("sm_people", JSON.stringify([Object.assign({}, A, { id: "t4gate" })]));
      $("checkWho").dispatchEvent(new Event("focus"));          /* refresh saved people */
      $("checkWho").value = "t4gate";
      const who = $("checkWho").value;
      if (!who) return { present: true, noPeople: true };
      $("checkAct").value = "travel";
      $("checkDate").value = "2026-09-21";
      $("checkPlace").value = "singapore";
      $("checkGo").click(); await nap(300);
      const sgp = $("checkOut").textContent;
      const sgpRahu = (sgp.match(/Rahu Kalaya (\d\d:\d\d–\d\d:\d\d)/) || [])[1];
      /* the destination's own numbers, straight from the gated engine */
      const jdSgp = (Date.UTC(2026, 8, 21, 12, 0) - 480 * 60000) / 86400000 + 2440587.5;
      const eng = window.NEKATH.badWindows(jdSgp, 1.35, 103.82, 480).windows
        .filter((w) => w.key === "rahu")[0];
      $("checkPlace").value = "colombo";                        /* ONLY the place changes */
      $("checkGo").click(); await nap(300);
      const cmb = $("checkOut").textContent;
      const cmbRahu = (cmb.match(/Rahu Kalaya (\d\d:\d\d–\d\d:\d\d)/) || [])[1];
      $("checkOut").innerHTML = "";
      if (prior == null) localStorage.removeItem("sm_people"); else localStorage.setItem("sm_people", prior);
      return {
        present: true,
        renders: /Leans favourable|Mixed\.|steer around/.test(sgp) && /The litha that day:/.test(sgp) &&
          /sky against .*chart that day/.test(sgp) && /stays on this phone/.test(sgp),
        placeNamed: sgp.indexOf("Times to dodge that day in Singapore") >= 0,
        engineMatch: !!sgpRahu && sgpRahu === eng.startLocal + "–" + eng.endLocal,
        placeMoves: !!sgpRahu && !!cmbRahu && sgpRahu !== cmbRahu,
        detail: "sgp " + sgpRahu + " vs eng " + eng.startLocal + "–" + eng.endLocal + ", cmb " + cmbRahu,
      };
    }, ALEX);
    check("check panel: renders lean + litha + transits + privacy line from real engine output",
      panel.present && !panel.noPeople && panel.renders && panel.placeNamed, panel.detail);
    check("check panel: destination's OWN clock (matches engine for Singapore); place-only change moves the windows",
      panel.present && !panel.noPeople && panel.engineMatch && panel.placeMoves, panel.detail);

    /* ---- sprint T5: the range view — chronological day rows, tap-open detail
       that IS the single-day read (same checkDayHtml, compared byte for byte),
       and a stated 90-day cap, never a silent truncation. ---- */
    const range = await page.evaluate(async (A) => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const $ = (id) => document.getElementById(id);
      const prior = localStorage.getItem("sm_people");
      localStorage.setItem("sm_people", JSON.stringify([Object.assign({}, A, { id: "t5gate" })]));
      $("checkWho").dispatchEvent(new Event("focus"));
      $("checkWho").value = "t5gate";
      $("checkAct").value = "marriage";
      $("checkDate").value = "2026-09-01";
      $("checkDateEnd").value = "2026-10-30";
      $("checkPlace").value = "colombo";
      $("checkGo").click();
      for (let i = 0; i < 100 && /Reading the days/.test($("checkOut").textContent); i++) await nap(100);
      const rows = $("checkOut").querySelectorAll(".crow");
      const n = rows.length;
      const first = n ? rows[0].textContent : "", last = n ? rows[n - 1].textContent : "";
      const sum = $("checkOut").textContent;
      let row21 = null;
      rows.forEach((r) => { if (/^21 Sep/.test(r.textContent)) row21 = r; });
      const fav21 = !!row21 && /leans favourable/.test(row21.textContent);
      let match = false;
      if (row21) {
        row21.click(); await nap(150);
        const exp = row21.nextElementSibling;
        const expHtml = exp && exp.className === "cexp" ? exp.innerHTML : "";
        $("checkDateEnd").value = "";
        $("checkDate").value = "2026-09-21";
        $("checkGo").click(); await nap(400);
        /* the single-day read = the expansion byte for byte, then its own
           trailing save-this-check row (T6) — prefix equality is the contract */
        match = expHtml.length > 500 && $("checkOut").innerHTML.indexOf(expHtml) === 0;
      }
      /* the cap: a 200-day ask says so and renders exactly 90 rows */
      $("checkDate").value = "2026-09-01"; $("checkDateEnd").value = "2027-03-20";
      $("checkGo").click();
      for (let i = 0; i < 100 && /Reading the days/.test($("checkOut").textContent); i++) await nap(100);
      const capRows = $("checkOut").querySelectorAll(".crow").length;
      const capSaid = /Capped at 90 days/.test($("checkOut").textContent);
      $("checkOut").innerHTML = "";
      if (prior == null) localStorage.removeItem("sm_people"); else localStorage.setItem("sm_people", prior);
      return { n, chrono: /^01 Sep/.test(first) && /^30 Oct/.test(last),
        summary: /The short version:/.test(sum) && /would favour/.test(sum) && /steer around/.test(sum),
        fav21, match, capRows, capSaid };
    }, ALEX);
    check("range: 60 chronological day rows + planner summary; the T3 fixed day rides through favourable",
      range.n === 60 && range.chrono && range.summary && range.fav21,
      range.n + " rows, fav21=" + range.fav21);
    check("range: a tapped-open day IS the single-day read, byte for byte", range.match);
    check("range: a 200-day ask says 'Capped at 90 days' and renders exactly 90 rows",
      range.capRows === 90 && range.capSaid, range.capRows + " rows");

    /* ---- sprint T6: saved checks — the question is stored (never the answer),
       sig-linked to the person so backup/restore survives the fresh ids import
       assigns, pruned when the person goes, disclosed in the privacy copy. ---- */
    const saved = await page.evaluate(async (A) => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const $ = (id) => document.getElementById(id);
      const priorP = localStorage.getItem("sm_people"), priorC = localStorage.getItem("sm_checks");
      const restore = () => {
        if (priorP == null) localStorage.removeItem("sm_people"); else localStorage.setItem("sm_people", priorP);
        if (priorC == null) localStorage.removeItem("sm_checks"); else localStorage.setItem("sm_checks", priorC);
        $("checkOut").innerHTML = ""; window.onZodiacChange();
      };
      localStorage.setItem("sm_people", JSON.stringify([Object.assign({}, A, { id: "t6gate" })]));
      localStorage.removeItem("sm_checks");
      /* 1. run a check, label it, save it */
      $("checkWho").dispatchEvent(new Event("focus"));
      $("checkWho").value = "t6gate";
      $("checkAct").value = "marriage"; $("checkDate").value = "2026-09-21";
      $("checkDateEnd").value = ""; $("checkPlace").value = "colombo";
      $("checkGo").click(); await nap(300);
      const label = $("checkLabel"); if (label) label.value = "sign the lease";
      $("checkSaveBtn").click(); await nap(100);
      const stored = JSON.parse(localStorage.getItem("sm_checks") || "[]");
      const rec = stored[0] || {};
      const savedOk = stored.length === 1 && rec.act === "marriage" && rec.ds === "2026-09-21" &&
        rec.placeKey === "colombo" && rec.label === "sign the lease" && typeof rec.personSig === "string";
      const stripOk = /sign the lease/.test($("checkSaved").textContent) && /Run again/.test($("checkSaved").textContent);
      /* 2. re-run from the strip repopulates the form and re-renders the read */
      $("checkDate").value = "2026-01-01"; $("checkAct").value = "travel"; $("checkOut").innerHTML = "";
      $("checkSaved").querySelector("[data-crun]").click(); await nap(300);
      const rerunOk = $("checkDate").value === "2026-09-21" && $("checkAct").value === "marriage" &&
        /21 Sep 2026/.test($("checkOut").textContent) && /Marriage/.test($("checkOut").textContent);
      /* 3. backup round trip: wipe, restore from the file, sig re-links to the
         RE-IMPORTED person (who gets a fresh device id) */
      const payload = window.SMPeople.exportAll();
      const fileHasChecks = Array.isArray(payload.checks) && payload.checks.length === 1;
      localStorage.removeItem("sm_people"); localStorage.removeItem("sm_checks"); window.onZodiacChange();
      const res = window.SMPeople.importAll(JSON.parse(JSON.stringify(payload)));
      const back = JSON.parse(localStorage.getItem("sm_checks") || "[]");
      const roundTrip = res && res.checksAdded === 1 && back.length === 1 && back[0].label === "sign the lease";
      /* 3b. an orphan check (nobody matches its sig) is dropped, not kept */
      const orphan = JSON.parse(JSON.stringify(payload));
      orphan.checks[0].personSig = "nobody|1|1|1";
      localStorage.removeItem("sm_people"); localStorage.removeItem("sm_checks"); window.onZodiacChange();
      const res2 = window.SMPeople.importAll(orphan);
      const orphanDropped = res2 && res2.checksAdded === 0 && (localStorage.getItem("sm_checks") || "[]") === "[]";
      /* 4. deleting the person takes their saved checks along (prune in save) */
      localStorage.removeItem("sm_people"); localStorage.removeItem("sm_checks"); window.onZodiacChange();
      window.SMPeople.importAll(JSON.parse(JSON.stringify(payload)));   /* person + check back */
      const realConfirm = window.confirm; window.confirm = () => true;
      document.querySelector("#peopleList [data-del]").click(); await nap(200);
      window.confirm = realConfirm;
      const pruned = (localStorage.getItem("sm_checks") || "[]") === "[]" &&
        JSON.parse(localStorage.getItem("sm_people") || "[]").length === 0;
      /* 5. the privacy copy names the new stored category, both pages */
      const bkOk = /saved date-checks/.test(document.body.textContent);
      const priv = await (await fetch("privacy.html")).text();
      const privOk = /date-checks/.test(priv);
      restore();
      return { savedOk, stripOk, rerunOk, fileHasChecks, roundTrip, orphanDropped, pruned, bkOk, privOk };
    }, ALEX);
    check("saved checks: save with label, strip renders, re-run repopulates + recomputes",
      saved.savedOk && saved.stripOk && saved.rerunOk, JSON.stringify(saved));
    check("saved checks: backup round-trips sig-linked; orphans dropped on import",
      saved.fileHasChecks && saved.roundTrip && saved.orphanDropped, JSON.stringify(saved));
    check("saved checks: deleting the person prunes their checks; privacy copy names the category (both pages)",
      saved.pruned && saved.bkOk && saved.privOk, JSON.stringify(saved));

    /* the Sky diary lines used to be dead (a tester tapped one expecting the dial to
       jump and nothing happened). Now each entry time-travels the dial like the feed. */
    const diary = await page.evaluate(async () => {
      const cal = document.getElementById("cal");
      const rows = cal ? cal.querySelectorAll(".cal-ev") : [];
      if (!rows.length) return { present: false };
      const jd0 = window.SM.getJD();
      const pointer = getComputedStyle(rows[0]).cursor === "pointer";
      rows[0].click();
      await new Promise((r) => setTimeout(r, 120));
      const moved = Math.abs(window.SM.getJD() - jd0) > 0.5;
      window.SM.setJD(window.SM.nowJD());   // reset the dial for later gates
      return { present: true, pointer, moved };
    });
    check("diary: tapping a Sky-diary line time-travels the dial",
      !diary.present || (diary.pointer && diary.moved), diary.present ? "moved" : "no diary events in window");

    /* action buttons (do something) must read differently from a plain info tap:
       The owner flagged Decode-today / Open-chart / Get-a-nudge as too passive. */
    const actBtn = await page.evaluate(() => {
      const b = document.getElementById("explainToday");
      return { has: !!b && b.classList.contains("act"), bordered: b ? getComputedStyle(b).borderTopWidth !== "0px" : false };
    });
    check("buttons: action buttons (Decode today's sky) use the prominent .act style",
      actBtn.has && actBtn.bordered);

    /* ---- 3a3b. zodiac switch refreshes the Today card + Sky diary, not just the
       open sheet: both draw the Moon's sign / ingress signs in the active frame,
       so they must change when the dial's system changes (audit P2) ---- */
    const refresh = await page.evaluate(async () => {
      function setMode(m) { const z = document.getElementById("zmode"); z.value = m; z.dispatchEvent(new Event("change")); }
      const snap = () => ({ today: document.getElementById("today").innerHTML, cal: document.getElementById("cal").innerHTML });
      setMode("tropical"); await new Promise((r) => setTimeout(r, 700)); const a = snap();
      setMode("lahiri"); await new Promise((r) => setTimeout(r, 700)); const b = snap();
      setMode("tropical");
      return { todayChanged: a.today !== b.today, calChanged: a.cal !== b.cal };
    });
    check("zodiac switch refreshes Today card (Moon's sign in the active frame)", refresh.todayChanged);
    check("zodiac switch refreshes Sky diary (ingress signs/dates in the active frame)", refresh.calChanged);

    /* ---- 3a3d. visual theme: the picker re-tints both the chrome (--ink) and the
       dial palette (--dial-accent-rgb), persists, repaints the canvas without
       error, and cosmic is the default (no data-theme attribute) ---- */
    const theme = await page.evaluate(async () => {
      const root = document.documentElement;
      const read = () => ({
        attr: root.getAttribute("data-theme"),
        ink: getComputedStyle(root).getPropertyValue("--ink").trim(),
        accent: getComputedStyle(root).getPropertyValue("--dial-accent-rgb").trim(),
      });
      const sel = document.getElementById("theme");
      const before = read();
      sel.value = "litha"; sel.dispatchEvent(new Event("change"));
      await new Promise((r) => setTimeout(r, 120));
      const litha = read();
      const persisted = localStorage.getItem("sm_theme") === "litha";
      sel.value = "cosmic"; sel.dispatchEvent(new Event("change"));
      await new Promise((r) => setTimeout(r, 60));
      const back = read();
      localStorage.setItem("sm_theme", "cosmic");
      return { present: !!sel, cosmicDefault: before.attr === null || before.attr === "cosmic",
        lithaAttr: litha.attr, inkChanged: litha.ink !== before.ink, accentChanged: litha.accent !== before.accent,
        persisted, backCleared: back.attr === null };
    });
    check("theme: picker present, cosmic is the default (no attribute)", theme.present && theme.cosmicDefault);
    check("theme: litha re-tints chrome (--ink) + dial (--dial-accent-rgb) + persists",
      theme.lithaAttr === "litha" && theme.inkChanged && theme.accentChanged && theme.persisted);
    check("theme: switching back to cosmic clears the attribute", theme.backCleared);
    /* boot path: a saved theme must apply BEFORE first paint (head guard), and the
       canvas token cache must pick it up */
    await page.evaluate(() => localStorage.setItem("sm_theme", "litha"));
    await page.reload({ waitUntil: "networkidle0" });
    const booted = await page.evaluate(() => ({
      attr: document.documentElement.getAttribute("data-theme"),
      selVal: document.getElementById("theme").value,
    }));
    check("theme: saved theme applies on boot (head guard + control mirror)",
      booted.attr === "litha" && booted.selVal === "litha");

    /* ---- 3a3e. VISION TESTING (per the owner): no theme may have unreadable text,
       and each light theme must be full WCAG AA. Walks every visible text node,
       computes contrast vs its REAL background (skips gradient-backed elements it
       can't sample; treats the page gradient as the theme's constant). This gate
       guards every theme we add from here on. ---- */
    async function auditTheme(themeVal, pageBgRgb) {
      await page.evaluate((t) => localStorage.setItem("sm_theme", t), themeVal);
      await page.reload({ waitUntil: "networkidle0" });
      await sleep(500);
      await page.evaluate(() => { const tr = document.querySelector("#tbody tr"); if (tr) tr.click(); });
      await sleep(250);
      await page.evaluate(() => { const f = document.getElementById("fbFab"); if (f) f.click(); });
      await sleep(200);
      /* force the ON-DEMAND panels to render so their text is audited too: the brain
         answer (.decode-out p), the daily transit rows (.mh), synastry (.syn-h).
         These only appear on a query / for a person with live transits, so a naive
         audit misses them (this is exactly how the Grove .mh bug slipped through). */
      await page.evaluate(() => {
        const o = document.getElementById("decodeOut");
        if (o) { o.classList.add("show"); o.innerHTML = "<div class='decode-out'><h3>Sample <span class='si'>gloss</span></h3><p>Sample brain answer paragraph, here to exercise the decode-out body text contrast on this theme.</p><div class='synlist'><div class='syn-h'>Sun (sky now) at a hard 90 your Moon</div></div></div>"; }
        const m = document.getElementById("meToday");
        if (m) { m.classList.add("show"); m.innerHTML = "<div class='me-h'>Today for you</div><div class='me-flavour'>a flavour line</div><div class='me-rows'><div><div class='mh'><b>Jupiter</b> (sky now) at a hard 90 your <b>MC</b> <span class='kk'>+0.0</span></div><div class='src'>plain-words body explaining the transit</div></div></div><div class='me-next'>Coming up: something tomorrow</div>"; }
      });
      await sleep(120);
      return page.evaluate((themeBg) => {
        const P = (c) => { const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null; };
        const L = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const CR = (a, b) => { const l1 = L(a), l2 = L(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
        const OV = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) });
        const pageBg = P(themeBg);
        function bgOf(el) {
          let cur = el, acc = null;
          while (cur) {
            const cs = getComputedStyle(cur);
            if (cs.backgroundImage && cs.backgroundImage !== "none") return { g: true };
            const c = P(cs.backgroundColor);
            if (c && c.a > 0) {
              if (cur === document.body || cur === document.documentElement) return { bg: acc ? OV(acc, pageBg) : pageBg };
              acc = acc ? OV(acc, c) : c;
              if (c.a >= 0.98) return { bg: acc };
            }
            cur = cur.parentElement;
          }
          return { bg: acc ? OV(acc, pageBg) : pageBg };
        }
        const out = [];
        for (const el of document.querySelectorAll("body *")) {
          const s = getComputedStyle(el), r = el.getBoundingClientRect();
          if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0 || r.width < 2 || r.height < 2) continue;
          const txt = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join("");
          if (!txt) continue;
          const fg = P(s.color); if (!fg) continue;
          const B = bgOf(el); if (B.g) continue;
          const eff = fg.a < 1 ? OV(fg, B.bg) : fg, cr = CR(eff, B.bg);
          const size = parseFloat(s.fontSize), bold = +s.fontWeight >= 600;
          const need = (size >= 24 || (size >= 18.66 && bold)) ? 3 : 4.5;
          if (cr < need) out.push({ ratio: +cr.toFixed(2), need, text: txt.slice(0, 30) });
        }
        return out;
      }, pageBgRgb);
    }
    const THEME_BG = { cosmic: "rgb(17,24,48)", litha: "rgb(236,224,196)", tide: "rgb(220,235,233)", grove: "rgb(228,234,208)", ember: "rgb(26,16,19)" };
    const allFails = {};
    for (const t of Object.keys(THEME_BG)) allFails[t] = await auditTheme(t, THEME_BG[t]);
    await page.evaluate(() => localStorage.setItem("sm_theme", "cosmic"));
    await page.reload({ waitUntil: "networkidle0" });
    const belowAA = Object.entries(allFails).flatMap(([t, fs]) => fs.map((f) => ({ t, ...f }))).filter((f) => f.ratio < 4.5);
    check("vision: ALL five themes are full WCAG AA (>= 4.5:1), incl. on-demand panels", belowAA.length === 0,
      belowAA.map((f) => f.t + " " + f.ratio + " '" + f.text + "'").join(" | ").slice(0, 110));

    /* ---- 3a3f. THEME BY SIGN (the owner's favourite bit): setting your OWN chart
       auto-suggests a theme from your sun-sign element, unless you've hand-picked
       one. Drives the real form -> setMe path with a Scorpio (water) sun. ---- */
    const bySign = await page.evaluate(async () => {
      const nap = () => new Promise((r) => setTimeout(r, 160));
      localStorage.removeItem("sm_theme_userset");
      window.SMTheme.apply("cosmic", false);              // reset, NOT user-set
      const map = ["water", "fire", "earth", "air"].map((e) => window.SMTheme.forElement(e)).join(",");
      const f = document.getElementById("peopleForm").elements;
      f.pname.value = "WaterMe"; f.dob.value = "1988-11-02"; f.tob.value = "09:00";
      f.place.value = "custom"; document.getElementById("customPlace").style.display = "grid";
      f.clat.value = "6.93"; f.clon.value = "79.85"; f.ctz.value = "5.5";
      f.ismine.checked = true;
      document.getElementById("peopleForm").requestSubmit(); await nap(); await nap();
      const autoTheme = document.documentElement.getAttribute("data-theme");
      const toast = !!document.getElementById("smToast");
      window.SMTheme.apply("cosmic", true);               // a MANUAL pick must set the guard
      const guard = window.SMTheme.userSet();
      return { map, autoTheme, toast, guard };
    });
    check("theme-by-sign: element -> theme map (water/fire/earth/air)", bySign.map === "tide,ember,grove,cosmic", bySign.map);
    check("theme-by-sign: a water-sign 'me' auto-themes to Tide + toasts", bySign.autoTheme === "tide" && bySign.toast, bySign.autoTheme);
    check("theme-by-sign: a manual pick sets the guard (blocks future auto-suggest)", bySign.guard === true);
    await page.evaluate(() => { localStorage.setItem("sm_theme", "cosmic"); localStorage.removeItem("sm_theme_userset"); });
    await page.reload({ waitUntil: "networkidle0" });

    /* ---- 3a4. canvas keyboard access (a11y): focus dial, arrow to a planet,
       Enter opens its sheet ---- */
    const kb = await page.evaluate(async () => {
      const cv = document.getElementById("map");
      cv.focus();
      const focused = document.activeElement === cv && cv.getAttribute("tabindex") === "0";
      cv.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      cv.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await new Promise((r) => setTimeout(r, 200));
      return { focusable: focused, opened: document.getElementById("tray").classList.contains("show") &&
        /Where it sits/.test(document.getElementById("trayText").innerHTML) };
    });
    check("dial: keyboard focus + arrow + Enter opens a planet", kb.focusable && kb.opened);
    await page.evaluate(() => window.closeTray());

    /* ---- 3a3. feed: a rare event beyond the dial's data window must render
       from the stored scan record, not a live card at the wrong instant.
       DETERMINISTIC (audit 2026-07-22: the old version passed vacuously when the
       shipped data had no beyond-window event): a fixture page pins the app to
       the CORE slice (sky.js blocked) and injects a synthetic near-event past
       the core window into RARITY before boot. ---- */
    {
      const pB = await browser.newPage();
      await pB.setRequestInterception(true);
      pB.on("request", (r) => { if (/\/data\/sky\.js(\?|$)/.test(r.url())) r.abort(); else r.continue(); });
      await pB.evaluateOnNewDocument(() => {
        let rv;
        Object.defineProperty(window, "RARITY", {
          configurable: true,
          get() { return rv; },
          set(v) {
            try {
              const pk = Object.keys(v.pairs).find((k) => v.pairs[k].near && v.pairs[k].ret_yr && v.pairs[k].ret_yr.length);
              /* now+11.5y: past the core slice's end (~now+8y) so the click hits
                 the stored-record branch, yet inside the feed's jd1+4000-day
                 display horizon so the row still renders */
              const jd = Date.now() / 86400000 + 2440587.5 + 4200;
              const yr = new Date((jd - 2440587.5) * 86400000).getUTCFullYear();
              v.pairs[pk].near = (v.pairs[pk].near || []).concat([[jd, 0.05, yr + "-06-01"]]);
              window.__smSyntheticBeyond = pk;
            } catch (e) {}
            rv = v;
          }
        });
      });
      await pB.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
      await pB.waitForFunction("window.SM && document.querySelector('#feed .fev')", { timeout: 15000 });
      const beyond = await pB.evaluate(() => {
        const endYr = new Date((window.SM.window.jd1 - 2440587.5) * 86400000).getUTCFullYear();
        const rows = [...document.querySelectorAll("#feed .fev")];
        let hit = null;
        for (const r of rows) {
          const yr = +(r.querySelector(".fd") || {}).textContent?.match(/\d{4}/)?.[0];
          if (yr && yr > endYr) { hit = r; break; }
        }
        if (!hit) return { present: false, endYr, rows: rows.length };
        hit.click();
        const h = document.getElementById("decodeOut").innerHTML;
        return { present: true, stored: /almanac scan|past the range/.test(h), noZero: !/0°00′|NaN|undefined/.test(h) };
      });
      await pB.close();
      check("feed: beyond-window event uses stored record, not a wrong-time card (synthetic fixture)",
        beyond.present && beyond.stored && beyond.noZero,
        beyond.present ? "tested" : "FIXTURE MISSING endYr=" + beyond.endYr + " rows=" + beyond.rows);
    }

    /* ---- 3a2. natal table-edge clamp: a late-2100 birth used to silently lose
       Chiron + Lilith (past the interpolation tables) — now clamped ---- */
    const edge = await page.evaluate(() => {
      const c = window.computeChart(Date.UTC(2100, 11, 30, 12, 0), 6.93, 79.85);
      const keys = c.bodies.map((b) => b.key);
      return { chiron: keys.includes("chiron"), lilith: keys.includes("lilith"),
        finite: c.bodies.every((b) => isFinite(b.lon)) };
    });
    check("natal: 2100-12-30 birth keeps Chiron + Lilith (edge clamp)", edge.chiron && edge.lilith && edge.finite);

    /* ---- 3b. time-travel honesty: with the dial scrubbed off "now", the
       brain's sky block must carry BOTH skies, clearly split (tester bug
       2026-07-08: a feed tap parked the dial in 2028 and "today" questions
       were answered from the wrong year) ---- */
    const tt = await page.evaluate(() => {
      const SM = window.SM;
      SM.setJD(SM.nowJD() + 400);                        /* time-travel the dial */
      const sky = window.SMDecode.skyForTest();
      const st = JSON.parse(window.SMState());
      SM.setJD(Math.min(Math.max(SM.nowJD(), SM.window.jd0), SM.window.jd1));
      const skyNow = window.SMDecode.skyForTest();
      return {
        dualWhenScrubbed: /REAL SKY NOW/.test(sky) && /TIME-TRAVELLED/.test(sky),
        realFirst: sky.indexOf("REAL SKY NOW") < sky.indexOf("DIAL SKY"),
        singleWhenNow: !/TIME-TRAVELLED/.test(skyNow) && /the dial matches/.test(skyNow),
        stateFlags: st.timeTravelled === true && typeof st.dial === "string" && !!st.viewport
      };
    });
    check("brain sky: dual blocks when dial is time-travelled", tt.dualWhenScrubbed && tt.realFirst);
    check("brain sky: single block when dial is on now", tt.singleWhenNow);
    check("feedback state snapshot: flags time-travel + carries view", tt.stateFlags);
    const priv = await page.evaluate(() => {
      // seed a fake chat exchange, then compare full vs redacted state
      const full = JSON.parse(window.SMState(true));
      const auto = JSON.parse(window.SMState(false));
      return { fullShape: "lastQ" in full && "dial" in full, autoNoChat: auto.lastQ === "" && auto.lastA === "" && "dial" in auto };
    });
    check("privacy: auto error state omits chat text, feedback keeps it", priv.fullShape && priv.autoNoChat);

    /* ---- 4. birth chart mode ---- */
    await page.evaluate((a, b) => {
      localStorage.setItem("sm_people", JSON.stringify([a, b]));
      /* mark Alex as "me" so the daily card + push-note precompute paths run */
      localStorage.setItem("sm_me", [a.name, a.y, a.mo, a.d, a.hh, a.mm, Math.round(a.lat * 100), Math.round(a.lon * 100)].join("|"));
    }, ALEX, SAM);
    await page.reload({ waitUntil: "networkidle0" });
    await page.waitForFunction("window.SM && document.querySelector('.fev')", { timeout: 15000 });
    await page.evaluate(() => document.querySelector(".fev").click());
    await sleep(450);
    const birthFrozen = await page.evaluate(() => /Birth chart/.test(document.getElementById("dateRead").textContent));
    const dasha = await page.evaluate(() => {
      const h = document.getElementById("decodeOut").innerHTML;
      return { has: /mahadasha/i.test(h) && /Vimshottari/i.test(h),
        engine: !!window.DASHA && (function () {
          const t = window.DASHA.timeline(6.6667, 2451545); // mid-Ashwini -> Ketu 3.5y balance
          return t[0].en === "Ketu" && Math.abs(t[0].years - 3.5) < 0.01;
        })() };
    });
    check("dasha: engine correct + shown in chart", dasha.has && dasha.engine);

    /* ---- dasha follows the SELECTED frame (audit 2026-07-22 gap): switching
       zodiac must change the rendered dasha line for the open chart — the moon
       shifts ~24°, always a different nakshatra, so lord and/or balance move.
       Guards the whole-chart-consistency mandate for the one layer no test
       asserted behaviourally. ---- */
    const dashaFrame = await page.evaluate(async () => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const line = () => {
        /* the glossary pass wraps terms in spans, so anchor on the dasha gloss
           and compare the TAG-STRIPPED text of the line */
        const h = document.getElementById("decodeOut").innerHTML;
        const i = h.indexOf('data-g="dasha"');
        return i < 0 ? "" : h.slice(i, i + 400).replace(/<[^>]+>/g, "");
      };
      const before = line();
      const z = document.getElementById("zmode");
      z.value = "lahiri"; z.dispatchEvent(new Event("change")); await nap(700);
      const after = line();
      z.value = "tropical"; z.dispatchEvent(new Event("change")); await nap(700);
      return { before, after };
    });
    check("dasha: rendered line follows a zodiac switch (no hidden Lahiri re-pin)",
      dashaFrame.before && dashaFrame.after && dashaFrame.before !== dashaFrame.after,
      (dashaFrame.before || "EMPTY").slice(0, 60));
    const frame = await page.evaluate(() => {
      const h = document.getElementById("decodeOut").innerHTML;
      // expert 2026-07-08: footer must state ONE system throughout + no mixed
      // methods, and must NOT claim the layers "stay sidereal Lahiri"
      return /throughout/.test(h) && /no mixed methods/.test(h) && !/stay sidereal Lahiri/.test(h);
    });
    check("frame label: footer states one-system consistency (no mixed methods)", frame);
    const flav = await page.evaluate(() => {
      const me = document.getElementById("meToday").innerHTML;
      const todayBtn = document.getElementById("explainToday");
      return {
        moonLine: /The Moon's crossing/.test(me),
        greeting: /Today for you|here's your sky|Your sky today|What's up there|today's read/.test(me),
        noBrainBtn: !!todayBtn && !/Ask the brain/.test(todayBtn.textContent) && /Decode/.test(todayBtn.textContent),
      };
    });
    check("me-today: daily moon flavour + rotating greeting", flav.moonLine && flav.greeting);
    check("button: 'Ask the brain' renamed to 'Decode today'", flav.noBrainBtn);
    /* sprint T0, asserted HERE because a me-profile exists at this point (the
       earlier threading gate runs before anyone is saved): park the dial on a
       date and the me-card must read THAT day — banner + dated sky tag — and
       come back to "today" copy on Now. */
    const meThread = await page.evaluate(async () => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const txt = () => document.getElementById("meToday").textContent;
      window.SM.setJD(window.SM.nowJD() + 90);
      await nap(700);
      const parked = txt();
      window.SM.setJD(window.SM.nowJD());
      await nap(700);
      const back = txt();
      return {
        banner: /Reading the dial's date/.test(parked),
        dated: /\(sky \d\d [A-Z][a-z][a-z] \d{4}\)/.test(parked) || /quiet sky over your chart on \d\d/.test(parked),
        backToday: !/Reading the dial's date/.test(back),
      };
    });
    check("T0: me-today reads the dial's date (banner + dated sky tag), Now restores today",
      meThread.banner && meThread.dated && meThread.backToday, JSON.stringify(meThread));
    /* push notifications surfaced 2026-07-08: opt-in row on the me-today card,
       OFF by default, no longer dark-gated, no emoji in the copy */
    const pushUi = await page.evaluate(() => {
      const btn = document.getElementById("pushBtn");
      let on = null; try { on = localStorage.getItem("sm_push_on"); } catch (e) {}
      return { present: !!btn, offText: !!btn && /Get a daily nudge about your sky/.test(btn.textContent),
        noEmoji: !!btn && !/🔔|🔕/.test(btn.textContent), notOn: on !== "1" };
    });
    check("push: daily-nudge opt-in surfaced on me-today, off by default, no emoji",
      pushUi.present && pushUi.offText && pushUi.noEmoji && pushUi.notOn, "present=" + pushUi.present);
    const pp = await page.evaluate(() => {
      const P = window.PANCHANGA;
      // at a new moon the Moon-Sun elongation ~0 -> tithi Amavasya (30) or Pratipada (1)
      // build a synthetic: sunLon=100, moonLon=100 (elong 0) -> Shukla Pratipada tithi 1
      const newMoon = P ? P.compute(2451545, 100, 100) : null;
      // elong 180 -> tithi 16 (just past full)
      const full = P ? P.compute(2451545, 100, 280) : null;
      const todayHtml = document.getElementById("today").textContent;   /* textContent: gloss spans wrap panchanga/karana */
      return {
        engine: !!P && newMoon.tithi.num === 1 && newMoon.tithi.paksha === "Shukla" && full.tithi.num === 16,
        karana: !!P && newMoon.karana === "Kimstughna",
        shown: /Almanac \(panchanga\)/.test(todayHtml) && /karana/.test(todayHtml)
      };
    });
    check("panchanga: engine (tithi/karana) + shown in today card", pp.engine && pp.karana && pp.shown);
    await page.evaluate(() => (document.querySelector("#tbody tr[data-k='saturn']") || document.querySelector("#tbody tr")).click());
    await sleep(350);
    const birth = await page.evaluate(() => {
      const h = document.getElementById("trayText").innerHTML;
      return { shown: document.getElementById("tray").classList.contains("show"),
        chartSec: /Angles it makes in this chart/.test(h),
        noLive: !/What it's touching right now/.test(h) };
    });
    check("birth: dial freezes (no fake clock)", birthFrozen);
    check("birth: tap shows chart-angles, hides live section", birth.shown && birth.chartSec && birth.noLive);

    /* ---- 5. transit overlay ---- */
    await page.evaluate(() => document.querySelector("[data-act='map-transit']").click());
    await sleep(450);
    await page.evaluate(() => (document.querySelector("#tbody tr[data-k='mars']") || document.querySelector("#tbody tr")).click());
    await sleep(350);
    const transit = await page.evaluate(() => {
      const h = document.getElementById("trayText").innerHTML;
      return { touching: /What it's touching right now/.test(h), against: /Against Alex's birth chart/.test(h) };
    });
    check("transit: live + against-birth sections both present", transit.touching && transit.against);

    /* ---- 6. synastry overview -> drill -> back ---- */
    await page.evaluate(() => {
      /* option values are opaque person ids (audit 2026-07-22); pick by position */
      document.getElementById("cmpA").selectedIndex = 0;
      document.getElementById("cmpB").selectedIndex = 1;
      document.getElementById("cmpGo").click();
    });
    await sleep(400);
    const syn = await page.evaluate(() => {
      const t = document.getElementById("decodeOut").innerHTML;
      return { shown: document.getElementById("decodeOut").classList.contains("show"),
        prows: (t.match(/class=.prow synprow./g) || []).length,
        porondam: /Porondam/.test(t) && /agreements met/.test(t) && /\d\/10/.test(t) };
    });
    await page.evaluate(() => document.querySelector(".synprow").click());
    await sleep(300);
    const drill = await page.evaluate(() => {
      const t = document.getElementById("decodeOut").innerHTML;
      return { isDrill: /→ [^<]*chart<\/h3>/.test(t), back: /backsyn/.test(t) };
    });
    await page.evaluate(() => document.querySelector(".backsyn").click());
    await sleep(300);
    const backOk = await page.evaluate(() => /Tap one of/.test(document.getElementById("decodeOut").innerHTML));
    check("synastry: overview lists tappable placements", syn.shown && syn.prows >= 10, "prows=" + syn.prows);
    check("synastry: porondam score + agreements shown", syn.porondam);
    check("synastry: drill-down + back", drill.isDrill && drill.back && backOk);

    /* ---- 6a2. push: the on-device note precompute stashes two weeks of lines in
       Cache Storage (the UI itself is now surfaced — covered by the me-today gate). ---- */
    const push = await page.evaluate(async () => {
      const c = await caches.open("sm-store");
      const r = await c.match("/sm/push-notes");
      const notes = r ? await r.json() : null;
      const today = new Date().toLocaleDateString("en-CA");   /* LOCAL date keys */
      let repeats = 0, variety = true;
      if (notes) {
        for (let i = 1; i < notes.length; i++) if (notes[i].title === notes[i - 1].title && !/quiet sky/.test(notes[i].title)) repeats++;
        /* any 3 consecutive mornings must show >= 2 distinct headlines (quiet days exempt) */
        for (let i = 2; i < notes.length; i++) {
          const w = [notes[i - 2].title, notes[i - 1].title, notes[i].title];
          if (!w.some((t) => /quiet sky/.test(t)) && new Set(w).size < 2) variety = false;
        }
      }
      const complete = !!notes && notes.every((n) => n.day && n.title && n.body);
      return {
        stashed: !!notes && notes.length === 14 && complete,
        todayFirst: !!notes && notes[0] && notes[0].day === today,
        repeats, variety,
        dbg: notes ? notes.length + ":" + (notes[0] && notes[0].day) + " vs " + today + " repeats=" + repeats : "no stash" };
    });
    check("push: 14-day LOCAL-keyed note stash, today first", push.stashed && push.todayFirst, push.dbg);
    check("push: headline variety (no 3-day monotone, no back-to-back repeats)", push.repeats === 0 && push.variety, "repeats=" + push.repeats);

    /* ---- 6b. state lifecycle: deleting the SHOWN person must release the dial
       (audit 2026-07-07: it used to freeze on a ghost chart forever) ---- */
    await page.evaluate(() => document.querySelector(".fev").click());   // show Alex (freezes dial)
    await sleep(400);
    page.once("dialog", (d) => d.accept());
    await page.evaluate(() => document.querySelector("[data-del='0']").click());  // delete Alex from the list
    await sleep(400);
    const afterDel = await page.evaluate(() => ({
      frozen: /Birth chart/.test(document.getElementById("dateRead").textContent),
      playDisabled: document.getElementById("play").disabled,
      people: JSON.parse(localStorage.getItem("sm_people") || "[]").length
    }));
    check("state: deleting shown person releases the dial", !afterDel.frozen && !afterDel.playDisabled && afterDel.people === 1);

    /* ---- 6b2. a pending edit is ID-ANCHORED (audit 2026-07-22, upgraded from
       the old void-on-delete contract): edit Bea, then delete Anil from his open
       card so every index shifts under the pending edit. The submit must land on
       BEA (year proves the record), and Carys must survive untouched. ---- */
    const editSafe = await page.evaluate(async () => {
      const nap = () => new Promise((r) => setTimeout(r, 120));
      window.confirm = () => true;                        // auto-accept the delete prompt
      const mk = (n, y) => ({ name: n, y, mo: 6, d: 1, hh: 12, mm: 0, lat: 6.93, lon: 79.85, tz: 330, place: "Colombo" });
      localStorage.setItem("sm_people", JSON.stringify([mk("Anil", 1980), mk("Bea", 1985), mk("Carys", 1990)]));
      window.onZodiacChange();                            // rebuild the list without a reload
      await nap();
      document.querySelectorAll(".fev")[1].click(); await nap();          // open Bea's card (index 1)
      document.querySelector("[data-act='edit-person']").click(); await nap();  // arm the edit (id-anchored)
      document.querySelectorAll(".fev")[0].click(); await nap();          // open Anil's card (index 0)
      document.querySelector("[data-act='del-person']").click(); await nap();   // delete Anil; indices shift
      document.getElementById("peopleForm").elements.pname.value = "EDITED";
      document.getElementById("peopleForm").requestSubmit(); await nap();
      const out2 = JSON.parse(localStorage.getItem("sm_people") || "[]");
      return { names: out2.map((p) => p.name), years: out2.map((p) => p.y) };
    });
    check("state: pending edit stays anchored to its person through a delete (id, not index)",
      editSafe.names.length === 2 && editSafe.names[0] === "EDITED" && editSafe.years[0] === 1985 && editSafe.names[1] === "Carys",
      editSafe.names.join(",") + " / " + editSafe.years.join(","));

    /* ---- ask-box person chips: a tester couldn't tell they could scope a question
       to a saved chart. Each saved person gets a chip that drops their name into the
       ask box (which is what personContext matches on). ---- */
    const askChips = await page.evaluate(async () => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      localStorage.setItem("sm_people", JSON.stringify([{ name: "Nadia", y: 1990, mo: 3, d: 21, hh: 6, mm: 0, lat: 6.93, lon: 79.85, tz: 330, place: "Colombo" }]));
      window.onZodiacChange(); await nap();
      const chip = document.querySelector("#askPeople .ap-chip");
      const shown = !!chip && /Nadia/.test(chip.textContent);
      document.getElementById("q").value = "";
      if (chip) chip.click();
      const inserted = /\bNadia\b/.test(document.getElementById("q").value);
      localStorage.removeItem("sm_people"); window.onZodiacChange();   // clean up for later gates
      return { shown, inserted, gone: !document.querySelector("#askPeople .ap-chip") };
    });
    check("ask-box: a saved chart gets a tap-to-ask chip that drops its name into the question",
      askChips.shown && askChips.inserted && askChips.gone);

    /* tap-to-define glossary: the chart card's bare jargon (nakshatra name, Dasha,
       Rahu…) is dotted-underlined and tapping opens a definition popover at the word. */
    const gloss = await page.evaluate(async () => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      localStorage.setItem("sm_people", JSON.stringify([{ name: "Glossy", y: 1988, mo: 11, d: 2, hh: 9, mm: 0, lat: 6.93, lon: 79.85, tz: 330, place: "Colombo" }]));
      window.onZodiacChange(); await nap(80);
      const row = document.querySelector("#peopleList .fev");
      if (!row) return { opened: false };
      row.click(); await nap(650);                      // renderChart -> #decodeOut -> observer glossifies + scroll settles
      const spans = document.querySelectorAll("#decodeOut .gloss");
      if (spans[0]) spans[0].click();
      await nap(60);
      const popEl = document.querySelector(".gloss-pop");
      const defLen = popEl ? popEl.textContent.trim().length : 0;
      document.body.click();                             // dismiss
      document.getElementById("decodeOut").classList.remove("show");
      localStorage.removeItem("sm_people"); window.onZodiacChange();
      return { opened: true, glossCount: spans.length, popShown: !!popEl, popGone: !document.querySelector(".gloss-pop"), defLen };
    });
    check("glossary: chart-card jargon is dotted + tapping opens a definition popover, tap-away closes",
      !gloss.opened || (gloss.glossCount >= 2 && gloss.popShown && gloss.defLen > 25 && gloss.popGone),
      gloss.opened ? ("gloss=" + gloss.glossCount + " def=" + gloss.defLen) : "no people row");

    /* ---- 6b3. an OPEN chart panel must follow a zodiac switch too (audit 2026-07-08
       P2: onZodiacChange only re-rendered the list + Me Today, so an open #decodeOut
       chart kept the old frame while the dial's labels moved). ---- */
    const openChart = await page.evaluate(async () => {
      const nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const mk = (n) => ({ name: n, y: 1990, mo: 3, d: 21, hh: 6, mm: 0, lat: 6.93, lon: 79.85, tz: 330, place: "Colombo" });
      localStorage.setItem("sm_people", JSON.stringify([mk("Framey")]));
      window.onZodiacChange();                                   // rebuild list
      await nap(120);
      function setMode(m) { const z = document.getElementById("zmode"); z.value = m; z.dispatchEvent(new Event("change")); }
      setMode("tropical"); await nap(700);
      document.querySelector(".fev").click(); await nap(300);    // open Framey's chart
      const before = document.getElementById("decodeOut").innerHTML;
      setMode("lahiri"); await nap(800);                         // switch frame with the chart OPEN
      const after = document.getElementById("decodeOut").innerHTML;
      setMode("tropical");
      return { open: /decode-out|<h3>/.test(before), changed: before !== after };
    });
    check("state: an open chart panel refreshes to the new frame on zodiac switch",
      openChart.open && openChart.changed);

    /* ---- 6c. feedback: floating button opens a modal reachable even with a
       sheet drawer open (tester 2026-07-08) ---- */
    const fb = await page.evaluate(async () => {
      // open a tap-sheet first, then the feedback fab must still work over it
      const tr = document.querySelector("#tbody tr"); if (tr) tr.click();
      await new Promise((r) => setTimeout(r, 150));
      const fab = document.getElementById("fbFab");
      /* Feedback now lives in the sticky hero bar; still reachable over a sheet because
         the bar's z-index sits above the tray + scrim. */
      const heroZ = +getComputedStyle(document.querySelector(".hero")).zIndex;
      const trayZ = +getComputedStyle(document.getElementById("tray")).zIndex;
      const present = !!fab && heroZ > trayZ;
      fab.click();
      await new Promise((r) => setTimeout(r, 100));
      const modal = document.getElementById("fbModal");
      const open = !modal.hidden;
      // modal must paint ABOVE the sheet + scrim (higher z)
      const zModal = +getComputedStyle(modal).zIndex, zTray = +getComputedStyle(document.getElementById("tray")).zIndex;
      const focusable = !!document.getElementById("fbText");
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await new Promise((r) => setTimeout(r, 80));
      const closed = document.getElementById("fbModal").hidden;
      return { present, open, above: zModal > zTray, focusable, closed };
    });
    check("feedback: floating fab opens modal above sheets, Escape closes", fb.present && fb.open && fb.above && fb.focusable && fb.closed);
    await page.evaluate(() => window.closeTray());

    /* ---- 6d. porondam engine (Sri Lankan marriage match) ---- */
    const por = await page.evaluate(() => {
      const P = window.PORONDAM; if (!P) return { ok: false };
      const self = P.compute(P.fromMoon(45), P.fromMoon(45));   // same Moon
      const selfRajju = self.porondam.find((x) => x.key === "rajju");
      // a match returns 10 porondam + a score/grade
      const m = P.compute(P.fromMoon(297.9), P.fromMoon(66.0));
      return { ten: m.porondam.length === 10, scored: m.score >= 0 && m.score <= 10 && !!m.grade,
        selfRajjuFails: selfRajju && selfRajju.ok === false, coverKeys: new Set(m.porondam.map((x) => x.key)).size === 10 };
    });
    check("porondam: 10 agreements, scored, self-match fails Rajju", por.ten && por.scored && por.selfRajjuFails && por.coverKeys);

    /* ---- 6d. LAZY-LOAD RESILIENCE. (A) if the FULL grid (sky.js) fails, the app
       still runs fully on the core slice. (B) if the CORE boot file fails, it
       degrades to app.js's reload prompt with NO SM.SIGNS cascade from the
       unguarded consumers (tester error 2026-07-08). ---- */
    async function loadBlocking(pattern) {
      const p2 = await browser.newPage();
      const errs2 = [];
      p2.on("pageerror", (e) => errs2.push(e.message));
      p2.on("console", (m) => { if (m.type() === "error") errs2.push(m.text()); });
      await p2.setRequestInterception(true);
      p2.on("request", (r) => { if (pattern.test(r.url())) r.abort(); else r.continue(); });
      await p2.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 }).catch(() => {});
      await sleep(1100);
      const out = await p2.evaluate(() => {
        const y = (jd) => new Date((jd - 2440587.5) * 86400000).getUTCFullYear();
        return { body: document.body.innerText.slice(0, 300),
          smOk: !!(window.SM && window.SM.bodyAt && window.SM.bodyAt("sun")),
          jd1y: window.SM && window.SM.window ? y(window.SM.window.jd1) : null,
          rows: document.querySelectorAll("#tbody tr").length };
      }).catch(() => ({ body: "", smOk: false, jd1y: null, rows: 0 }));
      await p2.close();
      return { ...out, cascade: errs2.filter((e) => /SIGNS|is not an object|Cannot read prop/.test(e)).length };
    }
    const noFull = await loadBlocking(/\/data\/sky\.js(\?|$)/);
    check("resilience: full-grid (sky.js) failure -> app runs fully on the core slice",
      noFull.smOk && noFull.rows >= 13 && noFull.jd1y && noFull.jd1y < 2099 && noFull.cascade === 0,
      "jd1=" + noFull.jd1y + " rows=" + noFull.rows + " cascade=" + noFull.cascade);
    const noCore = await loadBlocking(/\/data\/sky-core\.js/);
    check("resilience: core boot failure -> reload prompt, no SM.SIGNS cascade",
      /didn't load|check your connection/i.test(noCore.body) && noCore.cascade === 0, "cascade=" + noCore.cascade);

    /* ---- cold date-jump (audit 2026-07-22 gap): a jump BEYOND the core slice
       while the full grid is still in flight must clamp to the core edge,
       remember the wish, and land exactly once the grid swaps in. The full-grid
       request is HELD (not failed) to pin the app on the core window. ---- */
    {
      const pJ = await browser.newPage();
      await pJ.setRequestInterception(true);
      let held = null;
      pJ.on("request", (r) => { if (/\/data\/sky\.js(\?|$)/.test(r.url())) held = r; else r.continue(); });
      await pJ.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
      await pJ.waitForFunction("window.SM && document.querySelector('#tbody tr')", { timeout: 15000 });
      const before = await pJ.evaluate(() => {
        const y = (jd) => new Date((jd - 2440587.5) * 86400000).getUTCFullYear();
        const j = document.getElementById("jump");
        j.value = "2090-06-15"; j.dispatchEvent(new Event("change"));
        return { clampedY: y(window.SM.getJD()), coreEndY: y(window.SM.window.jd1) };
      });
      const t0 = Date.now();
      while (!held && Date.now() - t0 < 12000) await sleep(150);   /* loader fires on idle */
      if (held) held.continue();
      await pJ.waitForFunction("window.__smSkyFull === true", { timeout: 20000 }).catch(() => {});
      const after = await pJ.evaluate(() => {
        const d = new Date((window.SM.getJD() - 2440587.5) * 86400000);
        return { full: !!window.__smSkyFull, y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, day: d.getUTCDate() };
      });
      await pJ.close();
      check("controls: cold jump clamps to the core edge, then lands the exact date after the grid swap",
        before.clampedY === before.coreEndY && after.full && after.y === 2090 && after.m === 6 && after.day === 15,
        "clamped=" + before.clampedY + " coreEnd=" + before.coreEndY + " landed=" + after.y + "-" + after.m + "-" + after.day);
    }

    /* ---- 6z. no em dashes in anything the app rendered (standing
       copy rule, 2026-08-11: the nekath sprint shipped several). By this point
       the run has rendered charts, sheets, nekath checks, the today card and
       the diary, so body.textContent covers the live copy surfaces. ---- */
    const dashes = await page.evaluate(() =>
      (document.body.textContent.match(/[^\n]{0,40}(?:—|\s–\s)[^\n]{0,40}/g) || []).slice(0, 3));
    check("copy: no em dashes (or spaced en dashes) in rendered text", dashes.length === 0, dashes.join(" | "));

    /* ---- 7. zero console errors across the whole run ---- */
    check("console: no errors anywhere", errors.length === 0, errors.slice(0, 3).join(" | "));
  } finally {
    await browser.close();
    srv.close();
  }

  const failed = results.filter((r) => !r.ok);
  console.log("\nStar Math smoke: " + (failed.length ? "FAILED (" + failed.length + "/" + results.length + " failing)" : "PASSED (" + results.length + "/" + results.length + ")"));
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => { console.error("Star Math smoke: FAILED (harness threw: " + e.message + ")"); process.exit(1); });
