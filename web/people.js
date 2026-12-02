/* Star Math Mansplained — People's charts. Birth data + charts live in
   localStorage ONLY (never sent anywhere except inside a chat question that
   names the person). Math: natal.js (verified vs pyswisseph ≤0.4′). */
(function () {
  "use strict";
  var SM = window.SM;
  if (!SM) return;   /* sky data failed to load -> app.js already shows a reload prompt; don't throw on SM.SIGNS */
  var KEY = "sm_people";
  var MEKEY = "sm_me";                 /* which saved chart is the user's own */
  var SALVAGE = "sm_people_salvage";   /* last unreadable sm_people payload, kept for diagnosis (2026-08-03) */
  var MAX_PEOPLE = 200;                /* cap saved charts. Was 10 (a tester guardrail after one added 5+);
                                          raised 2026-09-19 because the real user reads charts FOR other people, so 10
                                          was a working limit, not a safety one. clean() clamps every record to ~13 scalars
                                          with name/place <=40 chars (~200 bytes), so 200 is ~40KB against a ~5MB quota, and
                                          save() already fails honestly if storage is blocked or full. The cap is RAISED, not
                                          removed, so the backup-import path keeps a ceiling against a corrupt or hostile file.
                                          Editing an existing one is never blocked. */
  var SIGNS = SM.SIGNS;

  /* "me" is stored by a signature (clean() strips unknown fields, and an
     imported shared chart must not be able to claim it) */
  function sig(p) { return [p.name, p.y, p.mo, p.d, p.hh, p.mm, Math.round(p.lat * 100), Math.round(p.lon * 100)].join("|"); }
  /* opaque per-device record id: EVERY mutation resolves its target by id, never
     by list position — a stale index in one tab silently overwrote a different
     person after a delete in another tab (audit 2026-07-22 P1). Ids never leave
     the device: clean() drops them from imports, and load() re-mints missing ones. */
  function newId() { return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return i; return -1; }
  function isMe(p) { try { return !!p && localStorage.getItem(MEKEY) === sig(p); } catch (e) { return false; } }
  function getMe(list) {
    var s; try { s = localStorage.getItem(MEKEY); } catch (e) { return null; }
    if (!s) return null;
    for (var i = 0; i < list.length; i++) if (sig(list[i]) === s) return list[i];
    return null;
  }
  function setMe(p) { try { localStorage.setItem(MEKEY, sig(p)); } catch (e) {} }

  /* theme by sign: derive the person's TROPICAL sun-sign element (the "star sign"
     people know), and if they haven't hand-picked a theme, gently match one. */
  function elementOf(p) {
    try {
      var c = chartFor(p);
      var sun = c.bodies.filter(function (b) { return b.key === "sun"; })[0];
      if (!sun) return null;
      var trop = (((sun.sidLon + c.ayanamsa) % 360) + 360) % 360;
      return ["fire", "earth", "air", "water"][Math.floor(trop / 30) % 4];
    } catch (e) { return null; }
  }
  function themeToast(msg) {
    var el = document.getElementById("smToast");
    if (!el) {
      el = document.createElement("div"); el.id = "smToast";
      el.style.cssText = "position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 20px);transform:translateX(-50%);z-index:80;max-width:88vw;text-align:center;" +
        "background:var(--panel);color:var(--ink);border:1px solid var(--line-2);border-left:3px solid var(--brass);" +
        "border-radius:12px;padding:10px 15px;font-size:13.5px;box-shadow:var(--sh-card);opacity:0;transition:opacity .25s;pointer-events:none";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    requestAnimationFrame(function () { el.style.opacity = "1"; });
    clearTimeout(el._t); el._t = setTimeout(function () { el.style.opacity = "0"; }, 5200);
  }
  function maybeSuggestTheme(p) {
    if (!window.SMTheme || SMTheme.userSet()) return;   /* never override a manual pick */
    var el = elementOf(p); if (!el) return;
    var t = SMTheme.forElement(el);
    if (t === SMTheme.current()) return;
    SMTheme.apply(t, false);
    themeToast("Themed to " + SMTheme.label(t) + " for your " + el + " sign. Change it under the dial.");
  }

  var esc = window.SMCore.esc;   /* shared: astro-core.js */
  /* clamp an untrusted person object (from import) to safe, sane fields */
  function clean(o) {
    if (!o || typeof o !== "object") return null;
    var num = function (v, lo, hi, d) { v = +v; return isFinite(v) ? Math.min(Math.max(Math.round(v), lo), hi) : d; };
    var fl = function (v, lo, hi, d) { v = +v; return isFinite(v) ? Math.min(Math.max(v, lo), hi) : d; };
    var name = String(o.name == null ? "" : o.name).replace(/[\u0000-\u001f<>]/g, "").slice(0, 40).trim();
    if (!name) return null;
    var y = num(o.y, 1900, 2100, null); if (y === null) return null;
    return {
      name: name,
      y: y, mo: num(o.mo, 1, 12, 1), d: num(o.d, 1, 31, 1),
      hh: num(o.hh, 0, 23, 12), mm: num(o.mm, 0, 59, 0),
      lat: fl(o.lat, -90, 90, 0), lon: fl(o.lon, -180, 180, 0),
      tz: num(o.tz, -720, 840, 0),
      place: String(o.place == null ? "" : o.place).replace(/[\u0000-\u001f<>]/g, "").slice(0, 40),
      /* IANA zone id (drives the DST-correct conversion) — strict charset */
      zone: (typeof o.zone === "string" && /^[A-Za-z_+-]+(\/[A-Za-z_+-]+){1,2}$/.test(o.zone)) ? o.zone : undefined
    };
  }
  /* An unreadable list used to be INDISTINGUISHABLE from "no data": JSON.parse
     threw, we returned [], the app rendered an empty People list, and the
     user's next save overwrote the damaged payload — destroying the only
     evidence of what went wrong. A non-array parse ("null", an object) flowed
     straight through unguarded too. Now: keep the raw payload under a side key
     (once, never overwritten by a later good load) and report it, so a lost
     list leaves a trace instead of looking like a fresh install
     (2026-08-03, after a tester lost their charts with no error and no clue). */
  function load() {
    var raw; try { raw = localStorage.getItem(KEY); } catch (e) { return []; }
    if (raw == null || raw === "") return [];
    var list; try { list = JSON.parse(raw); } catch (e) { list = undefined; }
    if (list === null) return [];                    /* explicitly-stored null: empty, not damaged */
    if (!Array.isArray(list)) {
      try { if (!localStorage.getItem(SALVAGE)) localStorage.setItem(SALVAGE, String(raw).slice(0, 20000)); } catch (e2) {}
      window.smTrack && smTrack("list_parse_fail");
      return [];
    }
    /* one-time migration: records saved before opaque ids get one, persisted so
       identity stays stable across calls */
    var minted = false;
    for (var i = 0; i < list.length; i++) if (!list[i].id) { list[i].id = newId(); minted = true; }
    if (minted) try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    return list;
  }
  function save(list) {
    /* the one list write that wasn't exception-guarded: Safari private mode /
       quota throws here and used to abort the whole handler mid-mutation */
    try { localStorage.setItem(KEY, JSON.stringify(list)); }
    catch (e) { themeToast("Couldn't save: this browser is blocking storage (private mode or full)."); return false; }
    syncMe(list);        /* BEFORE mirror, so an orphaned "me" never re-mirrors */
    mirror(list);
    pruneChecks(list);   /* T6: a deleted person takes their saved checks along */
    return true;
  }
  /* ---- T6: saved checks — "stop re-typing the same question" ----
     On-device only (sm_checks), ride along in the backup file, and are keyed
     to a person by their SIGNATURE, not their device-local id: import assigns
     fresh ids, so an id link would orphan every check on restore, while the
     sig (name + birth data) survives any device hop. */
  var CKEY = "sm_checks", MAX_CHECKS = 30;
  function loadChecks() {
    try { var r = JSON.parse(localStorage.getItem(CKEY) || "[]"); return Array.isArray(r) ? r : []; }
    catch (e) { return []; }
  }
  function saveChecks(list) {
    try { localStorage.setItem(CKEY, JSON.stringify(list)); } catch (e) {}
    renderSavedChecks();
  }
  /* clamp one incoming record (backup files are untrusted input) */
  function cleanCheck(x, sigSet) {
    if (!x || typeof x !== "object") return null;
    var D = /^\d{4}-\d{2}-\d{2}$/;
    if (typeof x.personSig !== "string" || !sigSet[x.personSig]) return null;
    if (!window.NEKATH || !NEKATH.ACTIVITIES[x.act]) return null;
    if (typeof x.ds !== "string" || !D.test(x.ds)) return null;
    var de = typeof x.de === "string" && D.test(x.de) ? x.de : "";
    if (!PLACES[x.placeKey]) return null;
    return { id: typeof x.id === "string" ? x.id.slice(0, 20) : newId(),
      personSig: x.personSig, act: x.act, ds: x.ds, de: de,
      placeKey: x.placeKey, label: typeof x.label === "string" ? x.label.slice(0, 60) : "",
      savedAt: typeof x.savedAt === "number" ? x.savedAt : Date.now() };
  }
  function checkSig(c) { return [c.personSig, c.act, c.ds, c.de, c.placeKey, c.label].join("|"); }
  function pruneChecks(people) {
    var cks = loadChecks(), sigs = {}, kept = [];
    people.forEach(function (p) { sigs[sig(p)] = 1; });
    cks.forEach(function (c) { if (sigs[c.personSig]) kept.push(c); });
    if (kept.length !== cks.length) saveChecks(kept); else renderSavedChecks();
  }
  /* the sm_me marker IS identifying data (name + birth date/time/coords in the
     signature). If the person it points at is no longer in the list — deleted, or
     edited without re-marking — purge it AND its mirrors, including the
     personalised notification stash, or a deleted chart keeps greeting/nudging
     (audit 2026-07-10 P1). */
  function syncMe(list) {
    var s; try { s = localStorage.getItem(MEKEY); } catch (e) { return; }
    if (!s) return;
    for (var i = 0; i < list.length; i++) if (sig(list[i]) === s) return;   /* still valid */
    try { localStorage.removeItem(MEKEY); } catch (e) {}
    /* the cache mirrors (/sm/me, /sm/push-notes) are purged by mirror(), which runs
       right after this in save() — ONE async chain, so a delete can't interleave
       with a re-put */
    /* their chart is gone: the push subscription must die with it, or the daily
       generic tickle keeps arriving after the user removed their data
       (audit 2026-07-22) */
    if (window.SMPush && SMPush.teardown) SMPush.teardown();
    window.smTrack && smTrack("me_purged");
  }
  /* iOS home-screen PWAs get a SEPARATE localStorage from Safari, but Cache
     Storage is shared (iOS 14+) — mirror there so installing the app doesn't
     lose saved charts. */
  function mirror(list) {
    if (!("caches" in window)) return Promise.resolve();
    /* ops are CHAINED, not fire-and-forget (audit 2026-07-22): a detached delete
       could lose the race with an immediate reload, and hydrateFromCache would
       resurrect data the user just removed */
    return caches.open("sm-store").then(function (c) {
      var ops = [c.put("/sm/people", new Response(JSON.stringify(list), { headers: { "content-type": "application/json" } }))];
      /* the "me" designation must survive the same localStorage split, or the
         installed app forgets whose chart greets them (audit 2026-07-07) */
      var me; try { me = localStorage.getItem(MEKEY) || ""; } catch (e) { me = ""; }
      if (me) ops.push(c.put("/sm/me", new Response(me, { headers: { "content-type": "text/plain" } })));
      /* no "me" -> the marker AND the personalised notification stash are
         identifying residue; delete, never store an empty marker (audit 2026-07-10 P1) */
      else ops.push(c.delete("/sm/me"), c.delete("/sm/push-notes"));
      return Promise.all(ops);
    }).catch(function () {});
  }
  function hydrateFromCache() {
    if (load().length || !("caches" in window)) return Promise.resolve(false);
    return caches.open("sm-store").then(function (c) {
      return Promise.all([c.match("/sm/people"), c.match("/sm/me")]);
    }).then(function (rs) {
      return Promise.all([rs[0] ? rs[0].json() : null, rs[1] ? rs[1].text() : ""]);
    }).then(function (vals) {
      var list = vals[0], me = vals[1];
      if (!list || !list.length || load().length) return false;
      /* this restore write was the ONE unguarded setItem in the file: a quota
         error threw the whole chain into the silent catch below, so the "me"
         marker on the next line never landed either. The recovery path failed
         hardest exactly when storage was under pressure (2026-08-03). */
      try { localStorage.setItem(KEY, JSON.stringify(list)); }
      catch (e) { window.smTrack && smTrack("list_restore_fail"); return false; }
      if (me) try { localStorage.setItem(MEKEY, me); } catch (e) {}
      renderList(); renderMeToday();
      window.smTrack && smTrack("list_restored");
      return true;
    }).catch(function () { return false; });
  }
  /* Canary: the list is empty, but this device has clearly used the app before
     (a "me" marker, or it has already dismissed the intro). That is a LOST
     list, not a fresh install — and until now the two were indistinguishable in
     telemetry, which is why a real tester report couldn't be traced to a cause.
     Runs after the cache restore has had its chance, so a recovered list is
     never reported as lost. */
  function lossCanary(recovered) {
    if (recovered || load().length) return;
    var hadMe = false, sawIntro = false;
    try { hadMe = !!localStorage.getItem(MEKEY); sawIntro = localStorage.getItem("sm_intro_seen") === "1"; }
    catch (e) { return; }
    if (!hadMe && !sawIntro) return;                 /* genuinely new device: nothing was lost */
    window.smTrack && smTrack(hadMe ? "data_lost_me" : "data_lost_seen");
  }
  /* Ask for durable storage. Everything this app owns lived in "best-effort"
     storage, which the browser may evict under pressure with no warning and no
     recovery — and the Cache Storage mirror sits in the SAME bucket, so it is
     evicted in the same sweep and protects nothing against it. Chrome
     auto-grants this for installed apps and high-engagement sites (no prompt),
     so it is close to free. Fire-and-forget: never block, never throw. */
  function requestDurableStorage() {
    try {
      if (!navigator.storage || !navigator.storage.persist || !navigator.storage.persisted) return;
      navigator.storage.persisted().then(function (already) {
        if (already) return null;
        return navigator.storage.persist().then(function (granted) {
          window.smTrack && smTrack(granted ? "storage_persist_ok" : "storage_persist_denied");
        });
      }).catch(function () {});
    } catch (e) {}
  }

  /* [id, name, lat, lon, standard-offset(min), IANA zone, region]. The zone
     drives the wall-clock -> UTC conversion (with DST); the offset is just the
     label. One source of truth: the dropdown is built from this. */
  var PLACE_LIST = [
    ["colombo", "Colombo", 6.93, 79.85, 330, "Asia/Colombo", "Sri Lanka"],
    ["kandy", "Kandy", 7.29, 80.63, 330, "Asia/Colombo", "Sri Lanka"],
    ["galle", "Galle", 6.05, 80.22, 330, "Asia/Colombo", "Sri Lanka"],
    ["jaffna", "Jaffna", 9.66, 80.02, 330, "Asia/Colombo", "Sri Lanka"],
    ["negombo", "Negombo", 7.21, 79.84, 330, "Asia/Colombo", "Sri Lanka"],
    ["anuradhapura", "Anuradhapura", 8.31, 80.40, 330, "Asia/Colombo", "Sri Lanka"],
    ["batticaloa", "Batticaloa", 7.72, 81.70, 330, "Asia/Colombo", "Sri Lanka"],
    ["chennai", "Chennai", 13.08, 80.27, 330, "Asia/Kolkata", "South Asia"],
    ["mumbai", "Mumbai", 19.08, 72.88, 330, "Asia/Kolkata", "South Asia"],
    ["delhi", "Delhi", 28.61, 77.21, 330, "Asia/Kolkata", "South Asia"],
    ["bengaluru", "Bengaluru", 12.97, 77.59, 330, "Asia/Kolkata", "South Asia"],
    ["kolkata", "Kolkata", 22.57, 88.36, 330, "Asia/Kolkata", "South Asia"],
    ["hyderabad", "Hyderabad", 17.39, 78.49, 330, "Asia/Kolkata", "South Asia"],
    ["karachi", "Karachi", 24.86, 67.01, 300, "Asia/Karachi", "South Asia"],
    ["lahore", "Lahore", 31.55, 74.34, 300, "Asia/Karachi", "South Asia"],
    ["dhaka", "Dhaka", 23.81, 90.41, 360, "Asia/Dhaka", "South Asia"],
    ["kathmandu", "Kathmandu", 27.72, 85.32, 345, "Asia/Kathmandu", "South Asia"],
    ["male", "Malé", 4.18, 73.51, 300, "Indian/Maldives", "South Asia"],
    ["singapore", "Singapore", 1.35, 103.82, 480, "Asia/Singapore", "SE & East Asia"],
    ["kualalumpur", "Kuala Lumpur", 3.14, 101.69, 480, "Asia/Kuala_Lumpur", "SE & East Asia"],
    ["jakarta", "Jakarta", -6.21, 106.85, 420, "Asia/Jakarta", "SE & East Asia"],
    ["manila", "Manila", 14.60, 120.98, 480, "Asia/Manila", "SE & East Asia"],
    ["hochiminh", "Ho Chi Minh City", 10.82, 106.63, 420, "Asia/Ho_Chi_Minh", "SE & East Asia"],
    ["yangon", "Yangon", 16.87, 96.20, 390, "Asia/Yangon", "SE & East Asia"],
    ["hongkong", "Hong Kong", 22.32, 114.17, 480, "Asia/Hong_Kong", "SE & East Asia"],
    ["shanghai", "Shanghai", 31.23, 121.47, 480, "Asia/Shanghai", "SE & East Asia"],
    ["beijing", "Beijing", 39.90, 116.41, 480, "Asia/Shanghai", "SE & East Asia"],
    ["taipei", "Taipei", 25.03, 121.57, 480, "Asia/Taipei", "SE & East Asia"],
    ["tokyo", "Tokyo", 35.68, 139.69, 540, "Asia/Tokyo", "SE & East Asia"],
    ["seoul", "Seoul", 37.57, 126.98, 540, "Asia/Seoul", "SE & East Asia"],
    ["dubai", "Dubai", 25.20, 55.27, 240, "Asia/Dubai", "Middle East"],
    ["abudhabi", "Abu Dhabi", 24.45, 54.38, 240, "Asia/Dubai", "Middle East"],
    ["muscat", "Muscat", 23.59, 58.41, 240, "Asia/Muscat", "Middle East"],
    ["doha", "Doha", 25.29, 51.53, 180, "Asia/Qatar", "Middle East"],
    ["riyadh", "Riyadh", 24.71, 46.68, 180, "Asia/Riyadh", "Middle East"],
    ["kuwait", "Kuwait City", 29.38, 47.99, 180, "Asia/Kuwait", "Middle East"],
    ["tehran", "Tehran", 35.69, 51.39, 210, "Asia/Tehran", "Middle East"],
    ["istanbul", "Istanbul", 41.01, 28.98, 180, "Europe/Istanbul", "Middle East"],
    ["telaviv", "Tel Aviv", 32.08, 34.78, 120, "Asia/Jerusalem", "Middle East"],
    ["london", "London", 51.51, -0.13, 0, "Europe/London", "Europe"],
    ["dublin", "Dublin", 53.35, -6.26, 0, "Europe/Dublin", "Europe"],
    ["lisbon", "Lisbon", 38.72, -9.14, 0, "Europe/Lisbon", "Europe"],
    ["paris", "Paris", 48.86, 2.35, 60, "Europe/Paris", "Europe"],
    ["berlin", "Berlin", 52.52, 13.40, 60, "Europe/Berlin", "Europe"],
    ["madrid", "Madrid", 40.42, -3.70, 60, "Europe/Madrid", "Europe"],
    ["rome", "Rome", 41.90, 12.50, 60, "Europe/Rome", "Europe"],
    ["amsterdam", "Amsterdam", 52.37, 4.90, 60, "Europe/Amsterdam", "Europe"],
    ["zurich", "Zurich", 47.38, 8.54, 60, "Europe/Zurich", "Europe"],
    ["stockholm", "Stockholm", 59.33, 18.07, 60, "Europe/Stockholm", "Europe"],
    ["athens", "Athens", 37.98, 23.73, 120, "Europe/Athens", "Europe"],
    ["moscow", "Moscow", 55.76, 37.62, 180, "Europe/Moscow", "Europe"],
    ["cairo", "Cairo", 30.04, 31.24, 120, "Africa/Cairo", "Africa"],
    ["nairobi", "Nairobi", -1.29, 36.82, 180, "Africa/Nairobi", "Africa"],
    ["lagos", "Lagos", 6.52, 3.38, 60, "Africa/Lagos", "Africa"],
    ["johannesburg", "Johannesburg", -26.20, 28.05, 120, "Africa/Johannesburg", "Africa"],
    ["casablanca", "Casablanca", 33.57, -7.59, 60, "Africa/Casablanca", "Africa"],
    ["addisababa", "Addis Ababa", 9.03, 38.74, 180, "Africa/Addis_Ababa", "Africa"],
    ["sydney", "Sydney", -33.87, 151.21, 600, "Australia/Sydney", "Oceania"],
    ["melbourne", "Melbourne", -37.81, 144.96, 600, "Australia/Melbourne", "Oceania"],
    ["brisbane", "Brisbane", -27.47, 153.03, 600, "Australia/Brisbane", "Oceania"],
    ["perth", "Perth", -31.95, 115.86, 480, "Australia/Perth", "Oceania"],
    ["auckland", "Auckland", -36.85, 174.76, 720, "Pacific/Auckland", "Oceania"],
    ["newyork", "New York", 40.71, -74.01, -300, "America/New_York", "Americas"],
    ["toronto", "Toronto", 43.65, -79.38, -300, "America/Toronto", "Americas"],
    ["chicago", "Chicago", 41.88, -87.63, -360, "America/Chicago", "Americas"],
    ["denver", "Denver", 39.74, -104.99, -420, "America/Denver", "Americas"],
    ["losangeles", "Los Angeles", 34.05, -118.24, -480, "America/Los_Angeles", "Americas"],
    ["vancouver", "Vancouver", 49.28, -123.12, -480, "America/Vancouver", "Americas"],
    ["mexicocity", "Mexico City", 19.43, -99.13, -360, "America/Mexico_City", "Americas"],
    ["saopaulo", "São Paulo", -23.55, -46.63, -180, "America/Sao_Paulo", "Americas"],
    ["buenosaires", "Buenos Aires", -34.60, -58.38, -180, "America/Argentina/Buenos_Aires", "Americas"],
    ["lima", "Lima", -12.05, -77.04, -300, "America/Lima", "Americas"],
    ["bogota", "Bogotá", 4.71, -74.07, -300, "America/Bogota", "Americas"],
    ["santiago", "Santiago", -33.45, -70.67, -240, "America/Santiago", "Americas"]
  ];
  var PLACES = {};
  PLACE_LIST.forEach(function (p) { PLACES[p[0]] = { name: p[1], lat: p[2], lon: p[3], tz: p[4], zone: p[5] }; });
  function tzLabel(min) {
    if (min === 0) return "UTC";
    var s = min < 0 ? "-" : "+", a = Math.abs(min), h = Math.floor(a / 60), m = a % 60;
    return s + h + (m ? ":" + String(m).padStart(2, "0") : "");
  }
  /* the grouped place <option> html, shared by the birth form (with Custom)
     and the Check-a-date panel (presets only — a check needs a city's sky,
     not a birth-minute-precise spot) */
  function placeOptionsHtml(includeCustom) {
    var order = [], byR = {};
    PLACE_LIST.forEach(function (p) { if (!byR[p[6]]) { byR[p[6]] = []; order.push(p[6]); } byR[p[6]].push(p); });
    return order.map(function (rg) {
      return "<optgroup label='" + rg + "'>" + byR[rg].map(function (p) {
        return "<option value='" + p[0] + "'>" + esc(p[1]) + " (" + tzLabel(p[4]) + ")</option>";
      }).join("") + "</optgroup>";
    }).join("") + (includeCustom ? "<option value='custom'>Custom…</option>" : "");
  }
  /* build the birth-form place dropdown from PLACE_LIST, grouped, Custom last */
  function buildPlaceOptions() {
    var f = document.getElementById("peopleForm");
    var sel = f && f.elements.place; if (!sel) return;
    sel.innerHTML = placeOptionsHtml(true);
  }
  var PLACE_BY_NAME = {};
  Object.keys(PLACES).forEach(function (k) { PLACE_BY_NAME[PLACES[k].name] = PLACES[k]; });
  /* real offset from the browser's IANA database (handles DST + historical
     shifts like Sri Lanka's +6:30/+6:00 window in 1996-2006) */
  function tzOffsetMin(zone, instantMs) {
    try {
      var parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(new Date(instantMs));
      var tzn = (parts.filter(function (x) { return x.type === "timeZoneName"; })[0] || {}).value || "GMT+0";
      var m = tzn.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
      if (!m) return null;
      return (m[1] === "-" ? -1 : 1) * (+m[2] * 60 + (+(m[3] || 0)));
    } catch (e) { return null; }
  }
  function wallToUTC(zone, y, mo, d, hh, mm) {
    var guess = Date.UTC(y, mo - 1, d, hh, mm);
    var o1 = tzOffsetMin(zone, guess); if (o1 === null) return null;
    var utc = guess - o1 * 60000;
    var o2 = tzOffsetMin(zone, utc);
    if (o2 !== null && o2 !== o1) utc = guess - o2 * 60000;
    return utc;
  }

  /* the 5 major aspects — PHRASING ONLY (glyph, verb phrase, plain meaning).
     The geometry (which angle, what orb, definitional-pair suppression) lives in
     astro-lore.js — people.js used to carry four parallel scan loops that had
     already drifted (they listed the definitional Rahu☍Ketu 0.0° as a real
     chart aspect). Audit 2026-07-07, thermo lens. */
  var ASPECTS = [
    [0, "☌", "sitting on top of", "A <b>conjunction</b>. Same spot on the dial, so the two blend together, for better or worse. The loudest one."],
    [60, "⚹", "at a friendly 60°", "A <b>sextile</b>. A gentle, cooperative angle. Read as opportunity: nice if you use it, quiet if you don't."],
    [90, "□", "at a hard 90°", "A <b>square</b>. The clash angle. Friction, stuff forced into the open. The one they'll warn you about."],
    [120, "△", "at an easy 120°", "A <b>trine</b>. The flow angle. Things click without effort. The one they'll be smug about."],
    [180, "☍", "directly opposite", "An <b>opposition</b>. A face-off across the sky. Push-pull, seesaw, relationship stuff."]
  ];
  var ASP_BY_ANGLE = {};
  ASPECTS.forEach(function (A) { ASP_BY_ANGLE[A[0]] = A; });
  var ORB = 3;
  /* tightest major aspect between two longitudes, rephrased in this file's
     voice; null when nothing is in orb. Aspect angles sit ≥30° apart with orbs
     ≤6°, so "tightest single match" ≡ the old scan-every-angle loops. */
  function detectAsp(lonA, lonB, orb) {
    var hit = window.SMLore.detect(lonA, lonB, orb);
    return hit ? { asp: ASP_BY_ANGLE[hit.asp[0]], orb: hit.orb } : null;
  }
  function anglesOf(c) {
    return [
      { key: "ac", en: "AC (rising)", si: "lagna", lon: c.lagna, axis: 1 },
      { key: "dc", en: "DC (descendant)", si: "setting point", lon: (c.lagna + 180) % 360, axis: 1 },
      { key: "mc", en: "MC (midheaven)", si: "highest point", lon: c.mc, axis: 2 },
      { key: "ic", en: "IC (root)", si: "lowest point", lon: (c.mc + 180) % 360, axis: 2 },
      { key: "vertex", en: "Vertex", si: "fated point", lon: c.vertex, axis: 3 }
    ];
  }
  /* aspects a single point makes to every other natal point (5 majors, 3 deg) */
  function natalAspectsFor(c, key) {
    var pts = c.bodies.concat(anglesOf(c));
    var me = pts.filter(function (p) { return p.key === key; })[0];
    if (!me) return [];
    /* AC-DC / MC-IC are locked at 180° by construction — drop the same-axis
       partner from the pool; SMLore drops the definitional Rahu-Ketu pair */
    var pool = pts.filter(function (o) { return !(me.axis && o.axis === me.axis); });
    return window.SMLore.aspectsFrom(me, pool, ORB).map(function (h) {
      return { o: h.o, asp: ASP_BY_ANGLE[h.asp[0]], orb: h.orb };
    });
  }

  /* degree-level read for a tapped placement, matching the dial's tap sheet:
     navamsa + avastha (sidereal grahas only), any degree flag, and the modern
     'degree theory' tint. Angles carry no sidereal degree of their own here, so
     they get the flags + degree theory but not navamsa/avastha. */
  var GRAHA = { sun: 1, moon: 1, mercury: 1, venus: 1, mars: 1, jupiter: 1, saturn: 1, rahu: 1, ketu: 1, uranus: 1, neptune: 1, pluto: 1, chiron: 1 };
  function angleSid(pk, c) {
    if (pk === "ac") return c.sidLagna;
    if (pk === "dc") return (c.sidLagna + 180) % 360;
    if (pk === "mc") return c.sidMc;
    if (pk === "ic") return (c.sidMc + 180) % 360;
    return null;
  }
  function pointLoreHtml(pk, me, c) {
    var L = window.SMLore; if (!L) return "";
    var disp = me.lon, sid = (me.sidLon != null) ? me.sidLon : angleSid(pk, c), bits = [];
    if (GRAHA[pk] && sid != null) {
      bits.push("navamsa <b>" + SIGNS[L.navamsaIndex(disp)].en + "</b>");
      var av = L.avastha(disp); bits.push("<b>" + av.name + "</b> state (" + av.note + ")");
    }
    if (sid != null && L.gandanta(disp)) bits.push("<b>gandanta</b>, a karmic water-to-fire knot");
    if (L.anaretic(disp)) bits.push("<b>29° anaretic</b>, a finish-it degree");
    else if (L.freshDegree(disp)) bits.push("<b>0°</b>, a fresh ingress");
    var dt = L.degreeTheory(disp);
    bits.push("a <b>" + SIGNS[dt.signIx].en + "</b> degree by modern ‘degree theory’ (" + dt.vibe + ")");
    return "<p class='src'>Degree read: " + bits.join(" · ") + ".</p>";
  }

  var POINT_GLOSS = {
    lilith: "Lilith (Black Moon) isn't a rock. It's the empty focus of the Moon's oval orbit, the point where the Moon swings farthest from Earth. Read as the raw, unfiltered side of a person.",
    fortune: "The Part of Fortune isn't a body at all, it's arithmetic: rising sign + Moon \u2212 Sun, flipped for night births. Read as where things go your way with the least effort.",
    ac: "The AC, the rising sign. The point climbing over the eastern horizon at birth. How you meet the world. The front door of the chart.",
    dc: "The DC (Descendant). Directly opposite the rising point, setting in the west. The partner point, where the DK talk usually lands.",
    mc: "The MC (Midheaven). The degree highest in the sky at birth. Career, reputation, the public you.",
    ic: "The IC, the bottom of the sky. Opposite the MC. Home, family, roots. The private you.",
    vertex: "The Vertex. Where the chart's tilt crosses the western sky. Pop astrology calls it the fate point: meetings and turning points that feel scripted. Take it with salt, it's geometry.",
    chiron: "Chiron. A small icy body between Saturn and Uranus, about 50 years a lap. The wounded healer: the sore spot you end up helping other people with."
  };

  function chartFor(p) {
    /* resolve zone: explicit on the record, or by matching a preset place name */
    var zone = p.zone || (PLACE_BY_NAME[p.place] && PLACE_BY_NAME[p.place].zone);
    var utc = zone ? wallToUTC(zone, p.y, p.mo, p.d, p.hh, p.mm) : null;
    if (utc === null) utc = Date.UTC(p.y, p.mo - 1, p.d, p.hh, p.mm) - p.tz * 60000; /* custom / fallback */
    var c = window.computeChart(utc, p.lat, p.lon);   /* sidereal Lahiri internally */
    var zd = SM.zdelta();                              /* null = tropical */
    if (zd === null || zd !== 0) {                     /* shift into the selected system */
      var conv = function (l) { return (l + (zd === null ? c.ayanamsa : zd) + 360) % 360; };
      c = { jd: c.jd, ayanamsa: c.ayanamsa, lagna: conv(c.lagna), sidLagna: c.lagna,
            mc: conv(c.mc), sidMc: c.mc, vertex: conv(c.vertex),
            bodies: c.bodies.map(function (b) {
              return { key: b.key, en: b.en, si: b.si, lon: conv(b.lon), sidLon: b.lon };
            }) };
    } else {
      c.sidLagna = c.lagna; c.sidMc = c.mc;
      c.bodies.forEach(function (b) { b.sidLon = b.lon; });
    }
    return c;
  }
  function houseOf(lon, lagna) {
    return (Math.floor(lon / 30) - Math.floor(lagna / 30) + 12) % 12 + 1;
  }
  /* the DIAL's date, clamped to the data window (sprint T0). The transit panels
     read this instead of a hardcoded now, so parking the dial on a date makes
     every "today for you" surface describe that date. offNow: 12h+ off now. */
  function viewJD() {
    var v = SM.getJD ? SM.getJD() : SM.nowJD();
    if (SM.window) v = Math.min(Math.max(v, SM.window.jd0), SM.window.jd1);
    return v;
  }
  function offNowAt(jd) { return Math.abs(jd - SM.nowJD()) > 0.5; }
  /* ---- plain-English transit meaning: WHO in the sky, WHAT of yours it
     touches, and WHY that might matter. The list should read like a sentence,
     not a geometry problem. ---- */
  var TRANSIT_ACTOR = {
    sun: "The Sun (vitality, the spotlight)", moon: "The Moon (mood, the fast one)",
    mercury: "Mercury (talk, plans, messages)", venus: "Venus (love, money, ease)",
    mars: "Mars (drive, heat, friction)", jupiter: "Jupiter (luck, growth, more of everything)",
    saturn: "Saturn (the taskmaster: limits and hard lessons)",
    rahu: "Rahu (the north node: hunger, obsession)", ketu: "Ketu (the south node: letting go)",
    chiron: "Chiron (the old wound that teaches)"
  };
  var NATAL_TARGET = {
    sun: "your Sun (your core self)", moon: "your Moon (your feelings and comfort)",
    mercury: "your Mercury (how you think and talk)", venus: "your Venus (love and money)",
    mars: "your Mars (your drive and temper)", jupiter: "your Jupiter (where you grow)",
    saturn: "your Saturn (your discipline and fears)", uranus: "your Uranus (your wild card)",
    neptune: "your Neptune (your dreams and blur)", pluto: "your Pluto (your buried power)",
    rahu: "your Rahu (your craving)", ketu: "your Ketu (your old baggage)",
    chiron: "your Chiron (your sore spot)", lilith: "your Lilith (your unfiltered side)",
    fortune: "your Part of Fortune (where things come easy)",
    ac: "your Ascendant (how you come across)", dc: "your Descendant (your relationships)",
    mc: "your Midheaven (career and reputation)", ic: "your IC (home and roots)",
    vertex: "your Vertex (fated meetings)"
  };
  var ASPECT_QUALITY = { 0: "is sitting right on", 60: "is at an easy angle to", 90: "is pushing hard against", 120: "is flowing smoothly to", 180: "is squarely opposite" };
  var ASPECT_SOWHAT = {
    0: "its energy fuses with that part of you. The loudest contact there is.",
    60: "a gentle opening you can lean into if you catch it.",
    90: "friction that shoves something into the open. The useful kind of stress.",
    120: "an easy, supportive flow. This part of life clicks with little effort right now.",
    180: "a push and pull, usually felt through other people. You get tugged two ways."
  };
  function transitPlain(x) {
    var who = TRANSIT_ACTOR[x.t.key] || (x.t.en + " in the sky");
    var where = NATAL_TARGET[x.n.key] || ("your natal " + x.n.en);
    var so = ASPECT_SOWHAT[x.asp[0]] || "";
    so = so ? " " + so.charAt(0).toUpperCase() + so.slice(1) : "";
    return who + " " + (ASPECT_QUALITY[x.asp[0]] || "is aspecting") + " " + where + "." + so;
  }

  /* scan the next 60 days for the weightiest transit about to perfect against
     this chart. Slower/heavier planets win over a passing Sun; ties break
     sooner. Each mover's daily track is computed once (cheap). */
  var TRANSIT_WEIGHT = { saturn: 6, jupiter: 5, rahu: 4, ketu: 4, mars: 3, sun: 1, mercury: 1, venus: 1 };
  var TRANSIT_VERB = { 0: "meets", 60: "gently angles", 90: "squares", 120: "trines", 180: "sits opposite" };
  function nextTransit(c, asOfJD) {
    var natal = c.bodies.concat(anglesOf(c)), jd0 = asOfJD == null ? SM.nowJD() : asOfJD, best = null;
    Object.keys(TRANSIT_WEIGHT).forEach(function (tk) {
      var track = [], en = tk;
      for (var d = 1; d <= 60; d++) { var t = SM.bodyAt(tk, jd0 + d); if (t) { track.push(t.dlon); en = t.en; } else track.push(null); }
      for (var i = 0; i < natal.length; i++) {
        var nlon = natal[i].lon;
        for (var d2 = 0; d2 < track.length; d2++) {
          if (track[d2] == null) continue;
          var det = detectAsp(track[d2], nlon, 0.6);
          var hit = det && det.asp;
          if (hit) {
            var w = TRANSIT_WEIGHT[tk], jd = jd0 + d2 + 1;
            if (!best || w > best.w || (w === best.w && jd < best.jd)) best = { en: en, n: natal[i], asp: hit, jd: jd, w: w };
            break;
          }
        }
      }
    });
    return best;
  }

  function transitRowsHtml(c, asOfJD, plain) {
    /* asOfJD: the dial's date (sprint T0) \u2014 labels stop claiming "now" when the
       dial is parked elsewhere. Default stays now for any legacy caller.
       plain (T4): rows without the .tasp tap affordance + hint \u2014 the check
       panel has no drill-down handler, and a dead "tap me" would lie. */
    var jd = asOfJD == null ? SM.nowJD() : asOfJD;
    var off = offNowAt(jd), skyTag = off ? "(sky " + dfmt(jd) + ")" : "(sky now)";
    var hits = transitAspects(c, jd).slice(0, 8);
    if (!plain) lastAspects = hits;
    if (!hits.length) return { n: 0, html: "<p class='src'>Nothing within orb " +
      (off ? "on " + dfmt(jd) : "today") + ". A quiet sky for this chart.</p>" };
    var h = "<div class='synlist'>";
    hits.forEach(function (x, i) {
      h += "<div class='synrow" + (plain ? "" : " tasp' data-a='" + i + "' style='cursor:pointer") + "'>" +
        "<div class='syn-h'>" + x.t.en + " " + skyTag + " " + x.asp[2] + " your <b>" + x.n.en + "</b> " +
        "<span class='kk'>\u00b1" + x.orb.toFixed(1) + "\u00b0 " + (x.applying ? "closing" : "separating") + "</span></div>" +
        "<div class='src'>" + transitPlain(x) + "</div></div>";
    });
    h += "</div>" + (plain ? "" : "<p class='src'>Tap a line for the fuller read. Closing = getting more exact; separating = past its peak.</p>");
    return { n: hits.length, html: h };
  }
  /* ---- Vimshottari dasha display (engine: dasha.js) ---- */
  function dfmt(jd) { return new Date((jd - 2440587.5) * 86400000).toUTCString().slice(5, 16); }
  function dyear(jd) { return new Date((jd - 2440587.5) * 86400000).getUTCFullYear(); }
  function dashaLine(c) {
    if (!window.DASHA) return "";
    var moon = c.bodies[1], d = window.DASHA.at(moon.lon, c.jd, SM.nowJD());
    if (!d) return "";
    var s = "<p><b>Dasha:</b> currently <b>" + d.maha.en + "</b> mahadasha";
    if (d.antar) s += ", <b>" + d.antar.en + "</b> sub-period to " + dfmt(d.antar.endJD);
    s += ". <span class='si'>Vimshottari, the tradition's timing system, run off the birth Moon.</span></p>";
    return s;
  }
  function dashaFull(c) {
    if (!window.DASHA) return "";
    var moon = c.bodies[1], d = window.DASHA.at(moon.lon, c.jd, SM.nowJD());
    if (!d) return "";
    var ix = d.timeline.indexOf(d.maha);
    var h = "<p><b>Vimshottari dasha</b> (from the birth Moon in " + SM.nakOf(moon.lon).replace(/ p\d/, "") +
      "; each planet rules a season of life):</p><div class='rows'>";
    d.timeline.slice(Math.max(0, ix), ix + 5).forEach(function (m) {
      var run = m === d.maha;
      h += "<div" + (run ? " style='background:rgba(217,171,82,.08)'" : "") + "><span>" + m.en +
        (run ? " <b class='kk'>now</b>" : "") + "</span><b>" + dyear(m.startJD) + "\u2013" + dyear(m.endJD) + "</b></div>";
    });
    h += "</div>";
    if (d.antar) h += "<p class='src'>Within " + d.maha.en + ", the sub-periods: " +
      d.subs.map(function (a) { return a === d.antar ? "<b>" + a.en + " (now)</b>" : a.en; }).join(" \u00b7 ") + ".</p>";
    return h;
  }

  /* the ONE honest statement of the frame. Expert 2026-07-08: no mixed methods,
     so the whole chart is computed in the SELECTED system now, and this says so. */
  function frameNote() {
    var z = SM.zmode();
    if (z === "lahiri") return "Sidereal Lahiri throughout: signs, nakshatras, navamsa, dignities and dasha, one system (no mixed methods)";
    var sign = z === "tropical" ? "Tropical" : SM.zlabel().replace("SIDEREAL \u00b7 ", "");
    return sign + " throughout: signs, nakshatras, navamsa, dignities and dasha all computed in this one system (no mixed methods)";
  }
  function renderChart(p) {
    var c = chartFor(p);
    chartToMap(c, p.name);                           /* put their chart on the dial */
    var ls = SIGNS[Math.floor(c.lagna / 30)];
    var moon = c.bodies[1], sun = c.bodies[0];
    var h = "<h3>" + esc(p.name) + "</h3>";
    h += "<p>Sun sign <b>" + SIGNS[Math.floor(sun.lon / 30)].en + "</b>, moon sign <b>" +
      SIGNS[Math.floor(moon.lon / 30)].en + "</b>, rising <b>" + ls.en +
      "</b>, birth star <b>" + SM.nakOf(moon.lon).replace(/ p\d/, "") + "</b>.</p>";
    h += dashaLine(c);
    /* the dial above now shows THEIR chart — toggle what it displays.
       The active view is the brass (filled) button. */
    h += "<div class='pactions' style='margin:6px 0 2px'>" +
      "<button class='btn" + (personTransit ? "" : " primary") + "' data-act='map-birth'>Their birth sky</button>" +
      "<button class='btn" + (personTransit ? " primary" : "") + "' data-act='map-transit'>Today over their chart</button>" +
      "<button class='btn' data-act='map-today'>← Live sky</button></div>" +
      "<p class='src'>" + (personTransit
        ? "Dial: <b style='color:rgb(var(--dial-birth-rgb))'>violet dashed</b> rings are their birth planets, <b>coloured dots</b> are today's sky. Green spokes are their AC/DC/MC/IC. Tap any of them."
        : "The dial is showing their birth chart. Green spokes are AC/DC (the horizon) and MC/IC (the meridian). Tap them.") + "</p>";
    /* today (or the dial's day), for this person, up front */
    var vjd = viewJD(), voff = offNowAt(vjd);
    var tr = transitRowsHtml(c, vjd);
    h += "<p><b>" + (voff ? dfmt(vjd) : "Today") + " for " + esc(p.name) + "</b> (the " +
      (voff ? "dial's sky that day" : "sky right now") + " vs their chart):</p>" + tr.html;
    h += "<button class='btn act' data-act='ask-today' style='margin-top:8px'>Decode today for " + esc(p.name) + "</button>";
    /* the full chart is a show-more, not a greeting */
    h += "<div class='pactions'>" +
      (isMe(p)
        ? "<button class='btn' disabled style='opacity:.65'>★ This is your chart</button>"
        : "<button class='btn' data-act='set-me'>This is my chart</button>") +
      "<button class='btn' data-act='toggle-full'>Show full chart</button>" +
      "<button class='btn' data-act='edit-person'>Edit details</button>" +
      "<button class='btn' data-act='del-person'>Delete</button></div>";
    h += "<div class='fullchart' style='display:none'><div class='rows'>";
    anglesOf(c).forEach(function (a) {
      var s2 = SIGNS[Math.floor(a.lon / 30)];
      h += "<div class='prow' data-pk='" + a.key + "' style='cursor:pointer'><span>" + a.en + "</span><b>" +
        (a.lon % 30).toFixed(1) + "\u00b0 " + s2.en + " (" + s2.si + ")</b></div>";
    });
    var frameBodies = c.bodies.map(function (b) { return { key: b.key, lon: b.lon }; });
    var kk = window.VEDIC.charaKarakas(frameBodies);
    c.bodies.forEach(function (b) {
      var s = SIGNS[Math.floor(b.lon / 30)];
      var tag = kk[b.key] ? " <span class='kk'>" + kk[b.key][0] + "</span>" : "";
      h += "<div class='prow' data-pk='" + b.key + "' style='cursor:pointer'><span>" + b.en + tag + " <span class='si'>(" + b.si + ")</span></span><b>" +
        (b.lon % 30).toFixed(1) + "\u00b0 " + s.en + " \u00b7 house " + houseOf(b.lon, c.lagna) +
        " \u00b7 " + SM.nakOf(b.lon) + "</b></div>";
    });
    h += "</div><p class='src'>Tap any placement for every angle it makes to the rest of the chart.</p>";
    h += "<p><b>Karakas</b> (Jaimini, by degree-in-sign): ";
    h += window.VEDIC.KARAKAS.map(function (K) {
      var who = c.bodies.filter(function (b) { return kk[b.key] && kk[b.key][0] === K[0]; })[0];
      return K[0] + " = <b>" + (who ? who.en : "?") + "</b>";
    }).join(", ") + ". AK is the soul planet, DK the spouse planet. Those two come up the most.</p>";
    h += "<p><b>Dignities:</b> " + c.bodies.filter(function (b) { return window.VEDIC.exalt[b.key] != null; })
      .map(function (b) { return b.en + ": " + window.VEDIC.dignity(b.key, b.lon); }).join(" \u00b7 ") + ". <span class='si'>(computed in the selected system)</span></p>";
    h += dashaFull(c);
    h += "<p class='src'>" + frameNote() +
      " (ayan\u0101\u1e43\u015ba " + c.ayanamsa.toFixed(3) + "\u00b0 at birth) \u00b7 whole-sign houses \u00b7 stays on this device.</p>";
    var zoned = !!(p.zone || (PLACE_BY_NAME[p.place] && PLACE_BY_NAME[p.place].zone));
    if (!zoned && p.y >= 1996 && p.y <= 2006 && Math.abs(p.tz - 330) < 90) {
      h += "<p class='src'><b>Heads up:</b> Sri Lanka shifted its clocks between 1996\u20132006. You entered a custom offset, so double-check it against the real one for that date. A wrong offset can move the lagna a whole sign. (Preset places are handled automatically.)</p>";
    }
    h += "</div>";
    return h;
  }

  /* transit→natal aspects, orb 3°, in the current zodiac mode.
     asOfJD: compute for another day (push-note precompute); default now. */
  function transitAspects(c, asOfJD) {
    var jd = asOfJD == null ? SM.nowJD() : asOfJD, hits = [];
    var natal = c.bodies.concat(anglesOf(c));
    ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "rahu", "ketu", "chiron"].forEach(function (tk) {
      var t = SM.bodyAt(tk, jd), t2 = SM.bodyAt(tk, jd + 1);
      natal.forEach(function (n) {
        var det = detectAsp(t.dlon, n.lon, ORB);
        if (!det) return;
        var det2 = window.SMLore.detect(t2.dlon, n.lon, 90);   /* tomorrow's orb vs the same angle */
        var orb2 = det2 && det2.asp[0] === det.asp[0] ? det2.orb : 999;
        hits.push({ t: t, n: n, asp: det.asp, orb: det.orb, applying: orb2 < det.orb });
      });
    });
    hits.sort(function (a, b) { return a.orb - b.orb; });
    return hits;
  }

  /* ---- synastry: cross-aspects between two charts (one person's point to the
     other's), tightest first. Orb 6° — wider than transits, because these are
     the contacts that make a pairing click or grind. Tightness is the whole
     point: a 0.5° contact is felt, a 5° one is background. ---- */
  var SYN_ORB = 6;
  var SYN_MAIN = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "rahu", "ketu", "ac", "dc", "mc", "ic"];
  var SYN_FLAVOR = {   /* keyed by sorted planet keys — the standout human ones */
    "moon-sun": "core self meets feeling-self, the classic 'we just get each other' wire.",
    "sun-sun": "two egos on the same note: easy recognition, or a quiet rivalry.",
    "mars-venus": "desire meets drive, the attraction wire. Sparky.",
    "moon-venus": "warmth and care flow easily. Fond, comfortable.",
    "moon-moon": "you feel things the same way. Instinctive comfort.",
    "mars-mars": "two engines: great teammates, combustible rivals.",
    "saturn-sun": "one steadies the other, or weighs on them. Duty, commitment, the long haul.",
    "moon-saturn": "one grounds the other's feelings, or chills them. Security vs. distance.",
    "jupiter-sun": "one lifts the other. Generosity, growth, a bit of luck.",
    "venus-venus": "same taste in love and beauty. Easy affection."
  };
  function synastryAspects(cA, cB) {
    var A = cA.bodies.concat(anglesOf(cA)), B = cB.bodies.concat(anglesOf(cB)), hits = [];
    A.forEach(function (a) {
      if (SYN_MAIN.indexOf(a.key) < 0) return;
      B.forEach(function (b) {
        if (SYN_MAIN.indexOf(b.key) < 0) return;
        var det = detectAsp(a.lon, b.lon, SYN_ORB);
        if (det) hits.push({ a: a, b: b, asp: det.asp, orb: det.orb });
      });
    });
    hits.sort(function (x, y) { return x.orb - y.orb; });
    return hits;
  }
  /* one cross-aspect row, shared by the overview and the per-planet drill-down */
  function synRowHtml(pA, pB, x) {
    var tight = x.orb < 1 ? "very tight" : x.orb < 3 ? "tight" : "wide";
    var fl = SYN_FLAVOR[x.a.key + "-" + x.b.key] || SYN_FLAVOR[x.b.key + "-" + x.a.key] || "";
    return "<div class='synrow'><div class='syn-h'><b>" + esc(pA.name) + "'s " + x.a.en + "</b> " + x.asp[2] +
      " <b>" + esc(pB.name) + "'s " + x.b.en + "</b> <span class='kk'>±" + x.orb.toFixed(1) + "° " + tight + "</span></div>" +
      "<div class='src'>" + x.asp[3] + (fl ? " " + fl : "") + "</div></div>";
  }
  /* every angle ONE of person A's placements makes to the whole of person B's
     chart, tightest first — the synastry equivalent of the dial's "what it's
     touching". Uses the wider synastry orb. */
  function synDrillHtml(pA, pB, aKey) {
    var cA = chartFor(pA), cB = chartFor(pB);
    var a = cA.bodies.concat(anglesOf(cA)).filter(function (q) { return q.key === aKey; })[0];
    if (!a) return renderSynastry(pA, pB);
    var Bpts = cB.bodies.concat(anglesOf(cB)), hits = [];
    Bpts.forEach(function (b) {
      if (SYN_MAIN.indexOf(b.key) < 0) return;
      var det = detectAsp(a.lon, b.lon, SYN_ORB);
      if (det) hits.push({ a: a, b: b, asp: det.asp, orb: det.orb });
    });
    hits.sort(function (x, y) { return x.orb - y.orb; });
    var h = "<h3>" + esc(pA.name) + "'s " + a.en + " → " + esc(pB.name) + "'s chart</h3>";
    h += "<p class='src'>Every angle " + esc(pA.name) + "'s <b>" + a.en + "</b> makes to " + esc(pB.name) +
      "'s planets and angles, tightest first (within " + SYN_ORB + "°).</p>";
    h += hits.length
      ? "<div class='synlist'>" + hits.map(function (x) { return synRowHtml(pA, pB, x); }).join("") + "</div>"
      : "<p>Nothing within " + SYN_ORB + "°. " + esc(pA.name) + "'s " + a.en + " sits quietly against " + esc(pB.name) + "'s chart.</p>";
    h += "<p class='src backsyn' style='cursor:pointer'>&larr; back to " + esc(pA.name) + " &amp; " + esc(pB.name) + "</p>";
    return h;
  }
  /* Sri Lankan porondam (dasa porondam / 10) between two charts, from both
     birth Moons. Directional: A read as bride, B as groom (swap the dropdowns
     to reverse). Engine: porondam.js. */
  function porondamHtml(cA, cB, nameA, nameB) {
    if (!window.PORONDAM) return "";
    var P = window.PORONDAM;
    var res = P.compute(P.fromMoon(cA.bodies[1].lon), P.fromMoon(cB.bodies[1].lon));
    var h = "<div class='sec-h' style='color:var(--brass);font-size:10.5px;letter-spacing:.11em;text-transform:uppercase;margin:16px 0 6px'>Porondam &mdash; marriage match</div>";
    h += "<p class='src' style='margin:0 0 6px'>The Sri Lankan checklist (dasa porondam, 10 agreements), computed from both birth Moons. Reading <b>" + esc(nameA) + "</b> as the bride and <b>" + esc(nameB) + "</b> as the groom; swap the two above to reverse.</p>";
    h += "<div class='pct'><span class='pct-num'>" + res.score + "/10</span><span class='pct-lab'>agreements met &middot; <b>" + res.grade + "</b></span></div>";
    h += "<div class='rows'>";
    res.porondam.forEach(function (p) {
      h += "<div><span>" + (p.ok ? "\u2713 " : "\u2715 ") + p.name + (p.core ? " <span class='kk'>core</span>" : "") +
        "</span><b style='color:" + (p.ok ? "#7ec48a" : "#d6788f") + ";font-weight:600'>" + (p.ok ? "agrees" : "no") + "</b></div>";
    });
    h += "</div>";
    if (res.rajjuFail) h += "<p class='src' style='color:var(--brass-2);font-weight:600'>Rajju does not agree. The tradition treats a failed Rajju as a serious flag on its own, whatever the total, so a practitioner would weigh this heavily.</p>";
    h += "<p class='src'>Five of ten is the usual floor; the five <b>core</b> agreements (Dina, Gana, Yoni, Rasi, Rajju) carry the most weight. Reported as the tradition checks it, not asserted.</p>";
    return h;
  }
  function renderSynastry(pA, pB) {
    lastSynA = pA; lastSynB = pB;
    var cA = chartFor(pA), cB = chartFor(pB);
    var strong = synastryAspects(cA, cB).slice(0, 12);
    var h = "<h3>" + esc(pA.name) + " &amp; " + esc(pB.name) + "</h3>";
    h += "<p class='src'>Where their two charts line up. Each row is one person's point meeting the other's. Tighter orb, stronger pull: a 0.5° contact gets felt, a 5° one is background hum.</p>";
    if (!strong.length) {
      h += "<p>Nothing within " + SYN_ORB + "°. Their charts don't tightly interlock. Not a bad sign, just a quiet one.</p>";
    } else {
      h += "<div class='synlist'>";
      strong.forEach(function (x) { h += synRowHtml(pA, pB, x); });
      h += "</div><p class='src'>Tightest 12 shown. Conjunctions and oppositions hit hardest; trines flow, squares grind.</p>";
    }
    h += porondamHtml(cA, cB, pA.name, pB.name);
    /* per-planet drill-down: tap one of A's placements for just its links to B */
    h += "<p style='margin-top:14px'><b>Tap one of " + esc(pA.name) + "'s placements</b> for just the angles it makes to " + esc(pB.name) + "'s chart:</p>";
    h += "<div class='rows'>";
    cA.bodies.concat(anglesOf(cA)).forEach(function (a) {
      if (SYN_MAIN.indexOf(a.key) < 0) return;
      var s = SIGNS[Math.floor(a.lon / 30)];
      h += "<div class='prow synprow' data-sk='" + a.key + "' style='cursor:pointer'><span>" + a.en +
        "</span><b>" + (a.lon % 30).toFixed(1) + "° " + s.en + "</b></div>";
    });
    h += "</div>";
    personTransit = false; chartToMap(cA, pA.name);   /* person A's chart on the dial as context */
    return h;
  }

  var lastAspects = [], lastPerson = null, lastIx = null, editId = null, personTransit = false;
  var lastSynA = null, lastSynB = null;   /* the pair behind an open synastry view */
  /* deleting a synastry participant must release the pair AND the dial, or the
     deleted person's chart resurfaces via the drill-down / zodiac re-render
     (audit 2026-07-22) */
  function dropSynastryIf(gone) {
    if (!gone || !lastSynA || !lastSynB) return;
    if (gone.id !== lastSynA.id && gone.id !== lastSynB.id) return;
    lastSynA = lastSynB = null;
    out.classList.remove("show");
    if (window.SM && SM.showToday) SM.showToday();
  }
  /* mirror the shown person onto the star map (birth planets + AC/DC/MC/IC),
     or the live sky over their fixed angles when personTransit is on */
  function chartToMap(c, label) {
    if (window.SM && SM.showChart)
      SM.showChart({ bodies: c.bodies, ascSid: c.sidLagna, mcSid: c.sidMc, jd: c.jd, transit: personTransit, label: label || "" });
  }
  document.getElementById("decodeOut").addEventListener("click", function (ev) {
    var back = ev.target.closest(".backchart");
    if (back && lastPerson) {
      var out0 = document.getElementById("decodeOut");
      out0.innerHTML = renderChart(lastPerson); return;
    }
    /* synastry per-planet drill-down + its back link */
    var backsyn = ev.target.closest(".backsyn");
    if (backsyn && lastSynA && lastSynB) { out.innerHTML = renderSynastry(lastSynA, lastSynB); return; }
    var synprow = ev.target.closest(".synprow");
    if (synprow && lastSynA && lastSynB) { out.innerHTML = synDrillHtml(lastSynA, lastSynB, synprow.getAttribute("data-sk")); return; }
    var act = ev.target.getAttribute && ev.target.getAttribute("data-act");
    if (act && lastPerson) {
      if (act === "map-birth" || act === "map-transit") {
        personTransit = (act === "map-transit");
        out.innerHTML = renderChart(lastPerson);       /* re-applies to the dial + updates buttons */
        document.getElementById("map").scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (act === "map-today") {
        if (window.SM && SM.showToday) SM.showToday();
        document.getElementById("map").scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (act === "set-me") {
        setMe(lastPerson);
        mirror(load());   /* the form path mirrors via save(); this path must too, or
                             the "me" mark is lost across the Safari↔installed-PWA
                             storage split (audit 2026-07-22) */
        maybeSuggestTheme(lastPerson);
        window.smTrack && smTrack("set_me");
        out.innerHTML = renderChart(lastPerson);       /* button flips to "your chart" */
        renderList(); renderMeToday();                 /* badge + daily greeting appear */
      } else if (act === "toggle-full") {
        var fc = out.querySelector(".fullchart");
        var open = fc.style.display === "none";
        fc.style.display = open ? "block" : "none";
        ev.target.textContent = open ? "Hide full chart" : "Show full chart";
      } else if (act === "ask-today") {
        window.smTrack && smTrack("ask_today");
        document.getElementById("q").value = "what does today's sky mean for " + lastPerson.name + "?";
        document.getElementById("go").click();
      } else if (act === "del-person") {
        if (confirm("Delete " + lastPerson.name + "'s chart?")) {
          /* delete by IDENTITY (opaque id), never by position (audit 2026-07-09/22) */
          var people2 = load(), delIx = byId(people2, lastPerson.id);
          var gone2 = delIx >= 0 ? people2[delIx] : null;
          if (delIx >= 0) people2.splice(delIx, 1);
          save(people2);
          window.smTrack && smTrack("chart_deleted");   /* see the row-delete path: deletes were untracked (2026-08-03) */
          if (editId !== null && byId(people2, editId) < 0) editId = null;
          dropSynastryIf(gone2);
          renderList(); renderMeToday(); out.classList.remove("show");
          if (window.SM && SM.showToday) SM.showToday();   /* dial back to the live sky */
          lastPerson = null; lastIx = null;
        }
      } else if (act === "edit-person") {
        var f2 = form.elements;
        f2.pname.value = lastPerson.name;
        f2.dob.value = lastPerson.y + "-" + String(lastPerson.mo).padStart(2, "0") + "-" + String(lastPerson.d).padStart(2, "0");
        f2.tob.value = String(lastPerson.hh).padStart(2, "0") + ":" + String(lastPerson.mm).padStart(2, "0");
        var preset = Object.keys(PLACES).filter(function (k) { return PLACES[k].name === lastPerson.place; })[0];
        f2.place.value = preset || "custom";
        var cp = document.getElementById("customPlace");
        if (!preset) {
          cp.style.display = "grid";
          f2.clat.value = lastPerson.lat; f2.clon.value = lastPerson.lon; f2.ctz.value = lastPerson.tz / 60;
        } else cp.style.display = "none";
        editId = lastPerson.id;
        out.classList.remove("show");
        form.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    var prow = ev.target.closest(".prow");
    if (prow && lastPerson) {
      var pk = prow.getAttribute("data-pk");
      var c2 = chartFor(lastPerson);
      var pts2 = c2.bodies.concat(anglesOf(c2));
      var me = pts2.filter(function (q) { return q.key === pk; })[0];
      var s2 = SIGNS[Math.floor(me.lon / 30)];
      var hits2 = natalAspectsFor(c2, pk);
      var out2 = document.getElementById("decodeOut");
      var hh = "<h3>" + me.en + ", " + (me.lon % 30).toFixed(1) + "° " + s2.en + "</h3>" +
        (POINT_GLOSS[pk] ? "<p>" + POINT_GLOSS[pk] + "</p>" : "") +
        pointLoreHtml(pk, me, c2) +
        "<p><b>Angles this point makes in " + esc(lastPerson.name) + "'s chart</b> (within " + ORB + "°):</p>";
      hh += hits2.length ? "<div class='synlist'>" + hits2.map(function (x) {
        var ln = window.SMLore ? window.SMLore.mutualLines(x.asp[0], pk, me.en, x.o.key, x.o.en) : ["", ""];
        return "<div class='synrow'><div class='syn-h'>" + x.asp[1] + " " + x.asp[2] + " <b>" + x.o.en +
          "</b> <span class='kk'>" + x.asp[0] + "° ±" + x.orb.toFixed(1) + "°</span></div>" +
          "<div class='src'>" + x.asp[3] + " " + ln[0] + " " + ln[1] + "</div></div>";
      }).join("") + "</div>" : "<p class='src'>No major angles within orb. A loner placement.</p>";
      /* the dial-date's sky hitting this point (now, unless the dial is parked) */
      var dvjd = viewJD(), dvoff = offNowAt(dvjd);
      var th = transitAspects(c2, dvjd).filter(function (x) { return x.n.key === pk; });
      if (th.length) {
        hh += "<p><b>" + (dvoff ? "And the sky on " + dfmt(dvjd) : "And the sky right now") + ":</b></p><div class='synlist'>" + th.map(function (x) {
          var ln2 = window.SMLore ? window.SMLore.mutualLines(x.asp[0], x.t.key, x.t.en, pk, "your " + me.en) : ["", ""];
          return "<div class='synrow'><div class='syn-h'>" + x.t.en + " " + (dvoff ? "(sky " + dfmt(dvjd) + ")" : "(sky now)") + " " + x.asp[2] +
            " this point <span class='kk'>±" + x.orb.toFixed(1) + "° " + (x.applying ? "closing" : "separating") + "</span></div>" +
            "<div class='src'>" + ln2[0] + "</div></div>";
        }).join("") + "</div>";
      }
      hh += "<p class='src backchart' style='cursor:pointer'>&larr; back to the full chart</p>";
      out2.innerHTML = hh;
      return;
    }
    var row = ev.target.closest(".tasp"); if (!row) return;
    var x = lastAspects[+row.getAttribute("data-a")]; if (!x) return;
    /* uses the module-level `out` (#decodeOut) — a local `var out` here would
       hoist and shadow it undefined for the whole handler (map-transit etc.) */
    var extraGloss = POINT_GLOSS[x.n.key] ? "<p>" + POINT_GLOSS[x.n.key] + "</p>" : "";
    out.innerHTML = "<h3>" + x.t.en + " " + x.asp[1] + " natal " + x.n.en + "</h3>" +
      "<p><b>" + x.t.en + "</b> in the sky right now is <b>" + x.asp[2] + "</b> where <b>" + x.n.en +
      "</b> sat at the moment of birth: " + x.orb.toFixed(1) + "\u00b0 from exact and " +
      (x.applying ? "still closing in" : "already separating") + ".</p><p>" + x.asp[3] + "</p>" + extraGloss +
      "<p class='src'>Transits are today's sky knocking on a birth chart's fixed positions. Ask the box what they'd make of it.</p>";
    SM.select({ type: "body", key: x.t.key });
  });

  /* summary string for the chat brain */
  window.personContext = function (questionText) {
    var t = questionText.toLowerCase(), out = "";
    load().forEach(function (p) {
      /* whole-word match only: a saved "Sam" must NOT ride along on "same" —
         substring matching quietly attached people's charts to unrelated
         questions (audit 2026-07-07) */
      var nm = p.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (!new RegExp("(^|[^a-z0-9])" + nm + "([^a-z0-9]|$)", "i").test(t)) return;
      var c = chartFor(p);
      var lines = c.bodies.map(function (b) {
        var s = SIGNS[Math.floor(b.lon / 30)];
        return b.en + " (" + b.si + ") " + (b.lon % 30).toFixed(1) + "° " + s.en +
          ", house " + houseOf(b.lon, c.lagna) + ", " + SM.nakOf(b.lon);
      });
      var frameBodies = c.bodies.map(function (b) { return { key: b.key, lon: b.lon }; });
    var kk = window.VEDIC.charaKarakas(frameBodies);
      var kks = window.VEDIC.KARAKAS.map(function (K) {
        var who = c.bodies.filter(function (b) { return kk[b.key] && kk[b.key][0] === K[0]; })[0];
        return K[0] + "=" + (who ? who.en : "?");
      }).join(", ");
      out += "\nSAVED BIRTH CHART, " + p.name + " (" +
        frameNote() +
        ", whole-sign houses): lagna " + (c.lagna % 30).toFixed(1) + "° " +
        SIGNS[Math.floor(c.lagna / 30)].en + ". " + lines.join("; ") +
        ". Chara karakas (Jaimini 7-planet): " + kks + "." +
        (window.DASHA ? (function () {
          var d = window.DASHA.at(c.bodies[1].lon, c.jd, SM.nowJD());
          return d ? " VIMSHOTTARI DASHA now: " + d.maha.en + " mahadasha" +
            (d.antar ? ", " + d.antar.en + " antardasha until " + dfmt(d.antar.endJD) : "") +
            " (from the birth Moon in " + SM.nakOf(c.bodies[1].lon).replace(/ p\d/, "") + ")." : "";
        })() : "") +
        (function () {
          var hits = transitAspects(c).slice(0, 6);
          if (!hits.length) return " CURRENT TRANSITS: none within 3 deg orb today.";
          return " CURRENT TRANSITS vs this chart (3 deg orb): " + hits.map(function (x) {
            return x.t.en + " " + (x.asp[0] === 0 ? "conjunct" : x.asp[0] + " deg aspect to") +
              " natal " + x.n.en + " (" + x.orb.toFixed(1) + " deg, " + (x.applying ? "applying" : "separating") + ")";
          }).join("; ") + ".";
        })() +
        (function () {
          var mcS = SIGNS[Math.floor(c.mc / 30)].en;
          var na = ["sun","moon","mercury","venus","mars","jupiter","saturn"].reduce(function (acc, k) {
            natalAspectsFor(c, k).forEach(function (x) {
              var pair = [k, x.o.key].sort().join("+") + x.asp[0];
              if (acc.seen[pair]) return; acc.seen[pair] = 1;
              acc.rows.push(k + " " + (x.asp[0] === 0 ? "conjunct" : x.asp[0] + "deg") + " " + x.o.en + " (" + x.orb.toFixed(1) + "deg)");
            });
            return acc;
          }, { seen: {}, rows: [] }).rows.slice(0, 8);
          return " ANGLES: MC " + (c.mc % 30).toFixed(1) + "deg " + mcS +
            ", DC " + SIGNS[Math.floor(((c.lagna + 180) % 360) / 30)].en +
            ". NATAL ASPECTS (3deg orb): " + (na.length ? na.join("; ") : "none tight") + ".";
        })();
    });
    return out;
  };

  /* ---- UI ---- */
  var listEl = document.getElementById("peopleList"),
    form = document.getElementById("peopleForm"),
    out = document.getElementById("decodeOut");

  /* cross-tab reconciliation (audit 2026-07-22 P1): `storage` fires in OTHER
     tabs when this origin's localStorage changes. Refresh every view that holds
     people state, drop references to records that no longer exist, and void a
     pending edit whose target went away — mutations are id-anchored, so this is
     belt to that brace. */
  window.addEventListener("storage", function (ev) {
    if (ev.key !== null && ev.key !== KEY && ev.key !== MEKEY) return;
    var list = load();
    if (lastPerson) {
      var li = byId(list, lastPerson.id);
      if (li < 0) {
        lastPerson = null; lastIx = null;
        out.classList.remove("show");
        if (window.SM && SM.showToday) SM.showToday();
      } else { lastPerson = list[li]; lastIx = li; }
    }
    if (lastSynA && lastSynB && (byId(list, lastSynA.id) < 0 || byId(list, lastSynB.id) < 0)) {
      lastSynA = lastSynB = null;
      out.classList.remove("show");
      if (window.SM && SM.showToday) SM.showToday();
    }
    if (editId !== null && byId(list, editId) < 0) editId = null;
    renderList(); renderMeToday();
  });

  /* conditional order: a returning user with a profile wants their reading
     first, so lift it above the dial. A newcomer wants the dial (the wow), so
     the "add my chart" CTA sits just below it. */
  function positionMeToday() {
    var el = document.getElementById("meToday"), map = document.querySelector(".mapcard");
    if (!el || !map || !map.parentNode) return;
    if (getMe(load())) {
      if (el.nextElementSibling !== map) map.parentNode.insertBefore(el, map);   /* above the dial */
    } else {
      var ask = document.querySelector(".ask");                                  /* below the dial, before decode */
      if (ask && el.nextElementSibling !== ask) ask.parentNode.insertBefore(el, ask);
    }
  }

  /* the on-return greeting: what today's sky is doing to YOUR chart */
  /* daily freshness (the owner 2026-07-08: the card felt identical every day).
     Greeting rotates by day; the flavour line rides today's Moon nakshatra
     (which changes roughly daily) + its shakti from the verified data. */
  function meGreeting(name) {
    var n = esc(name);
    var opts = ["Today for you, " + n, n + ", here's your sky", "Your sky today, " + n,
      "What's up there for you, " + n, n + ", today's read"];
    return opts[Math.floor(SM.nowJD()) % opts.length];
  }
  function moonFlavour(jd) {
    if (!window.NAK_DATA) return "";
    if (jd == null) jd = SM.nowJD();
    var m = SM.bodyAt("moon", jd); if (!m) return "";
    var i = Math.floor((((m.dlon % 360) + 360) % 360) / (360 / 27));   /* dlon: nakshatra in the selected frame, matching the sign below */
    var d = window.NAK_DATA[i]; if (!d) return "";
    var name = SM.nakOf(m.dlon).replace(/ p\d/, "");
    var sign = SIGNS[Math.floor((((m.dlon % 360) + 360) % 360) / 30)].en;
    var power = (d.shakti.match(/power (?:to|of) (.+)/i) || [, ""])[1].trim().replace(/[.;].*$/, "");
    var tail = power ? ", the star of " + power : (d.nature ? ", " + d.nature.split(/[;.]/)[0].trim().toLowerCase() : "");
    var when = offNowAt(jd) ? "on " + dfmt(jd) : "today";
    return "<div class='me-flavour'>The Moon's crossing <b>" + name + "</b> (" + sign + ") " + when + tail + ".</div>";
  }

  function renderMeToday() {
    var el = document.getElementById("meToday"); if (!el) return;
    positionMeToday();
    var me = getMe(load());
    if (!me) {                                         /* no profile yet: a findable way in */
      el.innerHTML = "<div class='me-h'>Your daily sky</div>" +
        "<p class='src' style='margin:0 0 8px'>Add your own birth chart and this greets you each day with what the sky is doing to <b>you</b>.</p>" +
        "<button class='btn primary' data-me='setup'>Add my chart</button>";
      el.classList.add("show");
      return;
    }
    /* the card follows the DIAL's date (sprint T0): park the dial on a day and
       this reads YOUR sky for that day — the check-a-date use practitioners already
       does by hand (overlay + play). On now it reads exactly as before. */
    var vjd = viewJD(), voff = offNowAt(vjd);
    var c = chartFor(me), hits = transitAspects(c, vjd).slice(0, 3);
    var skyTag = voff ? "(sky " + dfmt(vjd) + ")" : "(sky now)";
    var h = "<div class='me-h'>" + meGreeting(me.name) + "</div>" + moonFlavour(vjd);
    if (voff) h += "<p class='src' style='margin:0 0 8px'>Reading the dial's date: <b>" + dfmt(vjd) +
      "</b>. Press Now under the map for today.</p>";
    if (!hits.length) {
      h += "<p class='src' style='margin:0'>A quiet sky over your chart " +
        (voff ? "on " + dfmt(vjd) : "today") + ". Nothing within 3°.</p>";
    } else {
      h += "<div class='me-rows'>";
      hits.forEach(function (x) {
        h += "<div><div class='mh'><b>" + x.t.en + "</b> " + skyTag + " " + x.asp[2] + " your <b>" + x.n.en +
          "</b> <span class='kk'>±" + x.orb.toFixed(1) + "°</span></div><div class='src'>" + transitPlain(x) + "</div></div>";
      });
      h += "</div>";
    }
    /* the running dasha: the tradition's big-picture 'season of life', which
       frames everything the transits above are doing (as of the shown date) */
    if (window.DASHA) {
      var dz = window.DASHA.at(c.bodies[1].lon, c.jd, vjd);
      if (dz) h += "<div class='me-next'>Your dasha" + (voff ? " then" : "") + ": <b>" + dz.maha.en + "</b> mahadasha" +
        (dz.antar ? ", <b>" + dz.antar.en + "</b> sub-period to " + dfmt(dz.antar.endJD) : "") +
        ". The tradition's season of life, from your birth Moon.</div>";
    }
    var nt = nextTransit(c, vjd);
    if (nt) {
      var days = Math.round(nt.jd - vjd);
      var when = days <= 1 ? (voff ? "the day after" : "tomorrow") : ("in about " + days + " days");
      var dstr = new Date((nt.jd - 2440587.5) * 86400000).toUTCString().slice(5, 16);
      h += "<div class='me-next'>Coming up" + (voff ? " after that" : "") + ": <b>" + nt.en + "</b> " + (TRANSIT_VERB[nt.asp[0]] || "aspects") +
        " your <b>" + nt.n.en + "</b> " + when + " (" + dstr + ").</div>";
    }
    h += "<button class='btn act' data-me='open' style='margin-top:10px'>Open your chart</button>";
    el.innerHTML = h; el.classList.add("show");
    /* push notes are for REAL mornings — only (re)stash when reading now, both
       for correctness and so a scrub doesn't recompute 14 days at 2.5Hz */
    if (!voff) stashPushNotes(c);
  }

  /* precompute the next two weeks of daily-push lines from the on-device chart
     and stash them in Cache Storage. The push server only ever sends an empty
     tickle; the service worker shows today's stashed line. The chart never
     leaves the device. (Dark until the push flag flips — stashing is harmless.)

     Correctness (2026-07-07, second pass): each note is computed for the sky at
     ~8am LOCAL on the morning it will actually be delivered (the sender fires
     at the subscriber's 8am), and keyed by LOCAL date. The ephemeris tables are
     deterministic, so a note computed two weeks early is exact for its morning.
     The old version keyed by UTC date and used app-open-time positions: fine
     for Saturn, plain wrong for the Moon (13°/day) by delivery time. */
  var NOTE_WEIGHT = { saturn: 6, jupiter: 5, rahu: 4, ketu: 4, chiron: 3.5, mars: 3,
    sun: 1.5, mercury: 1, venus: 1, moon: 0.5 };   /* moon leads only on quiet days */
  function noteTitle(x) { return x.t.en + " " + (TRANSIT_VERB[x.asp[0]] || "touches") + " your " + x.n.en; }
  /* a full or new moon within ~half a day — the sky event civilians actually
     hear about, and a natural breaker for long slow-transit stretches */
  function moonEvent(jd) {
    var m = SM.bodyAt("moon", jd), su = SM.bodyAt("sun", jd);
    if (!m || !su) return null;
    var e = ((m.dlon - su.dlon) % 360 + 360) % 360;
    var sg = SIGNS[Math.floor(m.dlon / 30)];
    if (e > 174 && e < 186) return { title: "Full Moon in " + sg.en,
      body: "The Moon sits opposite the Sun today, full in " + sg.en + " (" + sg.si + "). Big-feelings day in their book. Tap the dial to see it." };
    if (e < 6 || e > 354) return { title: "New Moon in " + sg.en,
      body: "Sun and Moon meet in " + sg.en + " (" + sg.si + ") today. The tradition reads it as a reset point. Tap the dial to see the pair sitting together." };
    return null;
  }
  /* one morning's note. Cascade, so a fortnight of the same slow square doesn't
     become fourteen identical lockscreen lines:
     1. a full/new moon today
     2. the weightiest transit whose headline didn't run in the last 2 notes
     3. the "coming up" teaser (its day-count changes daily, so it stays fresh)
     4. the long-runner, honestly framed with its day count
     5. quiet-sky line */
  function pickNote(c, jd, recent, runDays) {
    var ev = moonEvent(jd);
    if (ev && recent.indexOf(ev.title) < 0) return ev;
    var hits = transitAspects(c, jd);
    var scored = hits.map(function (x) {
      return { x: x, s: (NOTE_WEIGHT[x.t.key] || 1) * (1 - x.orb / (ORB + 1)) };
    }).sort(function (a, b) { return b.s - a.s; });
    for (var i = 0; i < scored.length; i++) {
      var t = noteTitle(scored[i].x);
      if (recent.indexOf(t) < 0) return { title: t, body: transitPlain(scored[i].x) };
    }
    var nt = nextTransit(c, jd);
    if (nt) {
      var days = Math.max(1, Math.round(nt.jd - jd));
      var ttl = "Coming up: " + nt.en + " " + (TRANSIT_VERB[nt.asp[0]] || "meets") + " your " + nt.n.en;
      if (recent.indexOf(ttl) < 0) return { title: ttl,
        body: (days === 1 ? "Tomorrow." : "In about " + days + " days.") + " Worth a look at the dial before it lands." };
    }
    if (scored.length) {
      var b = scored[0].x, bt = noteTitle(b);
      var n = (runDays[bt] || 0) + 1;
      return { title: bt + " (day " + n + ")",
        body: "Still running. " + transitPlain(b) + " Slow ones like this sit for a while; the grind is the point." };
    }
    return null;
  }
  function stashPushNotes(c) {
    if (!window.SMPushStash) return;
    var notes = [], recent = [], runDays = {};
    for (var d = 0; d < 14; d++) {
      /* 8am LOCAL on day d — Date handles the zone (and DST) for us */
      var m = new Date(); m.setDate(m.getDate() + d); m.setHours(8, 0, 0, 0);
      var jd = m.getTime() / 86400000 + 2440587.5;
      var day = m.toLocaleDateString("en-CA");            /* local YYYY-MM-DD */
      /* track how long each transit headline has been continuously in orb */
      var todays = {};
      transitAspects(c, jd).forEach(function (x) {
        var t = noteTitle(x);
        todays[t] = (runDays[t] || 0) + 1;
      });
      var note = pickNote(c, jd, recent, runDays);
      runDays = todays;
      if (!note) note = { title: "A quiet sky over your chart",
        body: "Nothing tight today. Open the dial to see what is on its way." };
      notes.push({ day: day, title: note.title, body: note.body });
      recent.push(note.title);
      if (recent.length > 2) recent.shift();              /* 2-day no-repeat window */
    }
    window.SMPushStash(notes);
  }

  function renderList() {
    var people = load();
    var meIx = -1;
    for (var mi = 0; mi < people.length; mi++) if (isMe(people[mi])) meIx = mi;
    var cmp = "";
    if (people.length >= 2) {
      var aDef = meIx >= 0 ? meIx : 0;                 /* default: compare YOU with someone */
      var bDef = aDef === 0 ? 1 : 0;
      var optA = people.map(function (p, i) { return "<option value='" + p.id + "'" + (i === aDef ? " selected" : "") + ">" + esc(p.name) + "</option>"; }).join("");
      var optB = people.map(function (p, i) { return "<option value='" + p.id + "'" + (i === bDef ? " selected" : "") + ">" + esc(p.name) + "</option>"; }).join("");
      cmp = "<div class='cmp'><div class='cmp-lab'>Compare two charts (synastry)</div>" +
        "<div class='cmp-row'><select id='cmpA' class='btn'>" + optA + "</select>" +
        "<select id='cmpB' class='btn'>" + optB + "</select>" +
        "<button class='btn primary' id='cmpGo'>Compare</button></div></div>";
    } else if (people.length === 1) {
      cmp = "<div class='cmp'><div class='cmp-lab'>Compare two charts (synastry)</div>" +
        "<p class='src' style='margin:0'>Save a second chart below, then a Compare button appears here to line up two people's planets.</p></div>";
    }
    listEl.innerHTML = cmp + (people.length ?
      people.map(function (p, i) {
        /* data-id anchors row actions to the PERSON, not the position: a stale
           tab's indices could share/delete/edit the wrong record (audit 2026-07-10/22) */
        return "<div class='fev' data-i='" + i + "' data-id='" + p.id + "'><div class='fp'>" + esc(p.name) +
          (isMe(p) ? "<span class='youtag'>YOU</span>" : "") +
          "</div><div class='fg'>" + p.y + "-" + String(p.mo).padStart(2, "0") + "-" + String(p.d).padStart(2, "0") +
          " " + String(p.hh).padStart(2, "0") + ":" + String(p.mm).padStart(2, "0") +
          " \u00b7 " + esc(p.place) + "</div><div class='fr' data-share='" + i + "' style='cursor:pointer'>↗</div><div class='fr' data-del='" + i + "'>✕</div></div>";
      }).join("") :
      "<p class='hint'>No one saved yet. Add yourself, or anyone whose chart you want to read, then ask the box about them by name.</p>");
    renderAskChips();
  }
  /* the ask box couldn't obviously scope a question to a saved chart (tester ask
     2026-07-08). personContext already injects a person's chart when their NAME is
     in the question, so a tap-to-insert chip per saved person surfaces it. */
  function renderAskChips() {
    var el = document.getElementById("askPeople"); if (!el) return;
    var people = load();
    if (!people.length) { el.innerHTML = ""; return; }
    el.innerHTML = "<span class='ap-lab'>Ask about</span>" + people.map(function (p) {
      return "<button type='button' class='chip ap-chip' data-id='" + p.id + "'>" + esc(p.name) +
        (isMe(p) ? " <span class='ap-you'>you</span>" : "") + "</button>";
    }).join("");
  }
  (function wireAskChips() {
    var el = document.getElementById("askPeople"); if (!el) return;
    el.addEventListener("click", function (ev) {
      var b = ev.target.closest(".ap-chip"); if (!b) return;
      var chipList = load(), chipIx = byId(chipList, b.getAttribute("data-id"));
      var p = chipIx >= 0 ? chipList[chipIx] : null;
      if (!p) { renderAskChips(); return; }   /* deleted in another tab: refresh, never guess */
      var q = document.getElementById("q"); if (!q) return;
      var cur = q.value.replace(/\s+$/, "");
      q.value = (cur ? cur + " " : "") + p.name + " ";   /* drop the name in; personContext matches it */
      q.focus();
      window.smTrack && smTrack("ask_person_chip");
    });
  })();
  /* resolve the person a row action targets by IDENTITY (opaque data-id), index
     as last-resort fallback — a stale tab's index must never hit the wrong
     record (audit 2026-07-10/22) */
  function rowPerson(ev, ix) {
    var list = load();
    var row = ev.target.closest(".fev");
    var want = row && row.getAttribute("data-id");
    if (want) {
      var i = byId(list, want);
      if (i >= 0) return { p: list[i], ix: i, list: list };
      return null;   /* the record is GONE (deleted elsewhere): do nothing rather than hit a neighbour */
    }
    return list[ix] ? { p: list[ix], ix: ix, list: list } : null;
  }
  listEl.addEventListener("click", function (ev) {
    if (ev.target.id === "cmpGo") {
      var ppl = load();
      var ia = byId(ppl, document.getElementById("cmpA").value), ib = byId(ppl, document.getElementById("cmpB").value);
      if (ia < 0 || ib < 0) { renderList(); return; }   /* someone was deleted in another tab */
      if (ia === ib) { alert("Pick two different people to compare."); return; }
      lastPerson = null;
      out.dataset.owner = "people";
      out.innerHTML = renderSynastry(ppl[ia], ppl[ib]);
      out.classList.add("show");
      window.smTrack && smTrack("synastry");
      document.getElementById("map").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    var sh = ev.target.getAttribute("data-share");
    if (sh !== null && sh !== undefined && sh !== "") {
      var hitS = rowPerson(ev, +sh);
      if (!hitS) return;
      var pp = hitS.p;
      /* fragment = never sent to the server; the recipient's browser decodes it.
         Strip the device-local id — the recipient mints their own. */
      var shareP = {}; for (var sk in pp) if (sk !== "id") shareP[sk] = pp[sk];
      var url = location.origin + location.pathname.replace(/index\.html$/, "") + "#p=" +   /* this site, wherever it lives */
        encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(shareP)))));
      var done = function () { ev.target.textContent = "✓"; setTimeout(function () { ev.target.textContent = "↗"; }, 1500); };
      window.smTrack && smTrack("chart_shared");
      if (navigator.share) navigator.share({ title: pp.name + "'s chart · Star Math", url: url }).then(done).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(done);
      return;
    }
    var del = ev.target.getAttribute("data-del");
    if (del !== null && del !== undefined && del !== "") {
      var hitD = rowPerson(ev, +del);
      if (!hitD) { renderList(); renderMeToday(); return; }   /* already gone elsewhere: just refresh */
      var gone = hitD.p;
      /* This row ✕ used to delete INSTANTLY, while the chart-view delete asked
         first — the same irreversible action held to two different standards.
         The ✕ sits one 10px gap from the share ↗ on a ~30px tap target, there
         is no undo, and we keep no server copy, so a single stray thumb was
         permanent and silent. A tester lost their charts on 2026-08-03 and did
         not believe they had deleted anything. Cancels are tracked: if
         mis-taps are as common as suspected, the metric will say so. */
      if (!confirm("Delete " + gone.name + "'s chart? This can't be undone.")) {
        window.smTrack && smTrack("chart_delete_cancelled");
        return;
      }
      /* re-resolve by id AFTER the prompt (same guard as the chart-view delete):
         confirm() blocks, but the list is re-read so nothing that changed while
         it was up can shift the target out from under the splice */
      var people = load(), dIx = byId(people, gone.id);
      if (dIx < 0) { renderList(); renderMeToday(); return; }   /* deleted elsewhere while the prompt was up */
      people.splice(dIx, 1); save(people);
      window.smTrack && smTrack("chart_deleted");   /* deletes were UNTRACKED: a user removing their own chart and a silent data wipe looked identical in telemetry (2026-08-03) */
      /* a pending edit of the DELETED record is void; edits of others are id-anchored */
      if (editId !== null && byId(people, editId) < 0) editId = null;
      dropSynastryIf(gone);
      /* if the dial is showing the deleted person, release it — otherwise it
         stays frozen on a ghost chart with the controls disabled forever */
      if (gone && lastPerson && sig(gone) === sig(lastPerson)) {
        lastPerson = null; lastIx = null;
        out.classList.remove("show");
        if (window.SM && SM.showToday) SM.showToday();
      } else if (lastPerson) {
        lastIx = -1;                                   /* re-anchor by identity */
        for (var di = 0; di < people.length; di++) if (sig(people[di]) === sig(lastPerson)) lastIx = di;
      }
      renderList(); renderMeToday(); return;
    }
    var row = ev.target.closest(".fev"); if (!row) return;
    var hitO = rowPerson(ev, +row.getAttribute("data-i"));
    if (!hitO) { renderList(); renderMeToday(); return; }
    lastIx = hitO.ix; lastPerson = hitO.p;
    personTransit = false;                              /* each open starts on their birth sky */
    out.dataset.owner = "people";
    out.innerHTML = renderChart(lastPerson);            /* also pushes the chart onto the dial */
    if (window.closeTray) window.closeTray();
    out.classList.add("show");
    document.getElementById("map").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  /* listener, not an inline onchange attribute (CSP hygiene, audit 2026-07-09):
     picking "custom" reveals the lat/lon/tz row */
  form.elements.place.addEventListener("change", function () {
    document.getElementById("customPlace").style.display = this.value === "custom" ? "grid" : "none";
  });
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = form.elements;
    var place;
    if (f.place.value === "custom") {
      var la = parseFloat(f.clat.value), lo = parseFloat(f.clon.value), tzh = parseFloat(f.ctz.value);
      if (isNaN(la) || isNaN(lo) || isNaN(tzh)) { alert("Custom place needs lat, lon and UTC offset (e.g. 5.5)"); return; }
      place = { name: "custom " + la.toFixed(2) + "," + lo.toFixed(2), lat: la, lon: lo, tz: Math.round(tzh * 60) };
    } else place = PLACES[f.place.value];
    var dt = f.dob.value.split("-"), tm = (f.tob.value || "12:00").split(":");
    if (dt.length !== 3) return;
    var people = load();
    var person = {
      name: f.pname.value.trim() || "Unnamed",
      y: +dt[0], mo: +dt[1], d: +dt[2], hh: +tm[0], mm: +tm[1],
      lat: place.lat, lon: place.lon, tz: place.tz, place: place.name
    };
    if (place.zone) person.zone = place.zone;
    person = clean(person);
    if (!person) { alert("That name didn't survive sanitising. Try plain letters."); return; }
    /* re-resolve the edit target by ID at commit time, mirroring the delete
       guard: a stale positional index after a cross-tab delete silently
       DESTROYED a different person's record (audit 2026-07-22 P1) */
    var ei = editId !== null ? byId(people, editId) : -1;
    if (ei >= 0) {
      /* editing changes the identity signature; if this record WAS "me", carry the
         marker over or syncMe would purge it as orphaned (audit 2026-07-10) */
      var wasMe = isMe(people[ei]);
      person.id = people[ei].id;                       /* identity survives the edit */
      people[ei] = person; editId = null;
      if (wasMe) setMe(person);
      window.smTrack && smTrack("chart_edited");
    }
    else if (people.length >= MAX_PEOPLE) { alert("You can keep up to " + MAX_PEOPLE + " people on here. Delete one to make room."); window.smTrack && smTrack("people_full"); return; }
    else {
      editId = null;                                   /* edit target deleted elsewhere: save as new, never overwrite a neighbour */
      for (var di2 = 0; di2 < people.length; di2++) if (sig(people[di2]) === sig(person)) {
        alert(person.name + " with that birth data is already saved."); return;
      }
      person.id = newId();
      people.push(person); window.smTrack && smTrack("chart_saved");
    }
    if (f.ismine && f.ismine.checked) { setMe(person); maybeSuggestTheme(person); window.smTrack && smTrack("set_me"); }
    if (!save(people)) return;                         /* storage blocked: list unchanged, keep the form */
    renderList(); renderMeToday(); form.reset();
    document.getElementById("customPlace").style.display = "none";
  });
  /* incoming shared chart: #p=<base64 person json> */
  (function importFromHash() {
    var m = location.hash.match(/[#&]p=([^&]+)/);
    if (!m) return;
    try {
      var pp = clean(JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1]))))));
      if (!pp) return;
      history.replaceState(null, "", location.pathname);
      var people = load(), dup = false;
      for (var ii = 0; ii < people.length; ii++) if (sig(people[ii]) === sig(pp)) dup = true;
      if (dup) { /* already saved — reopening the same link must not duplicate */ }
      else if (people.length >= MAX_PEOPLE) { alert("You're at the " + MAX_PEOPLE + "-person limit, so " + pp.name + "'s chart can't be added. Delete one first."); }
      else if (confirm("Add " + pp.name + "'s chart to your People? (It stays on this device.)")) {
        pp.id = newId();   /* ids are per-device; clean() drops any id in the shared payload */
        people.push(pp); save(people);
      }
    } catch (e) {}
  })();
  /* the daily "today for you" card: tap to open your full chart on the dial */
  var meEl = document.getElementById("meToday");
  if (meEl) meEl.addEventListener("click", function (ev) {
    var meAct = ev.target.getAttribute("data-me");
    if (meAct === "setup") {                            /* CTA → jump to the form, pre-tick "this is me" */
      var f = document.getElementById("peopleForm");
      var mine = f.querySelector("[name=ismine]"); if (mine) mine.checked = true;
      f.scrollIntoView({ behavior: "smooth", block: "center" });
      var nm = f.querySelector("[name=pname]"); if (nm) setTimeout(function () { nm.focus(); }, 450);
      return;
    }
    if (meAct !== "open") return;
    var pl = load(), me = getMe(pl); if (!me) return;
    lastPerson = me; lastIx = byId(pl, me.id);
    personTransit = false;
    out.dataset.owner = "people";   /* audit 2026-07-10: this open path missed the owner mark */
    out.innerHTML = renderChart(lastPerson);
    if (window.closeTray) window.closeTray();
    out.classList.add("show");
    document.getElementById("map").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  /* refresh the greeting when you come back to the app (PWA resume / tab focus) */
  ["visibilitychange", "focus", "pageshow"].forEach(function (evt) {
    (evt === "visibilitychange" ? document : window).addEventListener(evt, function () {
      if (document.hidden) return;
      renderMeToday();
    });
  });
  /* refresh WHATEVER chart panel is open so its signs/nakshatras/dasha/dignities/
     porondam follow the new frame too (audit 2026-07-08 P2: an open #decodeOut kept
     the old frame while the dial's labels moved) */
  function refreshOpenChart() {
    if (!out.classList.contains("show")) return;
    /* only repaint if the sheet still shows PEOPLE content (audit 2026-07-09): the
       decoder marks the sheet when it takes over (chat answer, name/pair card), and
       a zodiac switch must not stomp that with a stale chart. */
    if (out.dataset.owner !== "people") return;
    if (lastPerson) out.innerHTML = renderChart(lastPerson);
    else if (lastSynA && lastSynB) out.innerHTML = renderSynastry(lastSynA, lastSynB);
  }
  window.onZodiacChange = function () { renderList(); renderMeToday(); refreshOpenChart(); };
  /* dial time moved (sprint T0): the greeting card and an open person sheet
     follow the dial's date. Throttled at the source (app.js queueTime), so a
     scrub/play re-renders at ~2.5Hz max — this is a practitioner's overlay+play workflow
     with the words finally keeping up with the dial. */
  document.addEventListener("sm:time", function () { renderMeToday(); refreshOpenChart(); });

  /* ---- Backup / restore (2026-08-03) ----
     Charts live in localStorage only, so anything that clears this origin takes
     them with it — a browser data-clear, a wiped profile, a lost phone. The
     Cache Storage mirror does NOT cover that: it sits in the same storage
     bucket and dies in the same sweep. A file the user actually holds is the
     only real defence, so this is the data layer for it; backup.js is the UI.

     Import MERGES and never replaces: someone restoring after a partial loss
     must not have their surviving charts overwritten by an older file. */
  function exportAll() {
    var me = ""; try { me = localStorage.getItem(MEKEY) || ""; } catch (e) {}
    return { v: 1, app: "star-math", exported: new Date().toISOString(), people: load(), me: me, checks: loadChecks() };
  }
  function importAll(payload) {
    var res = { added: 0, duplicate: 0, invalid: 0, overflow: 0, meRestored: false, total: 0 };
    if (!payload || typeof payload !== "object" || !Array.isArray(payload.people)) return null;   /* not one of our files */
    var list = load();
    for (var i = 0; i < payload.people.length; i++) {
      /* every incoming record goes through the same clamp as a shared link:
         a backup file is untrusted input, it may have been hand-edited */
      var p = clean(payload.people[i]);
      if (!p) { res.invalid++; continue; }
      var dup = false;
      for (var j = 0; j < list.length; j++) if (sig(list[j]) === sig(p)) { dup = true; break; }
      if (dup) { res.duplicate++; continue; }
      if (list.length >= MAX_PEOPLE) { res.overflow++; continue; }
      p.id = newId();                                  /* ids are per-device; clean() already dropped any in the file */
      list.push(p); res.added++;
    }
    /* restore the "me" marker ONLY if that person is actually present now —
       otherwise save()'s syncMe would purge it a moment later, and an orphaned
       marker is identifying residue in its own right (audit 2026-07-10) */
    if (payload.me) {
      for (var k = 0; k < list.length; k++) if (sig(list[k]) === payload.me) {
        try { localStorage.setItem(MEKEY, payload.me); res.meRestored = true; } catch (e) {}
        break;
      }
    }
    /* T6: saved checks ride along. Sig-linked, so they survive the fresh ids
       import assigns; a check whose person is not in the FINAL list is dropped
       (orphan-free by construction). Every record is clamped like a shared
       link — a backup file is untrusted input. */
    res.checksAdded = 0;
    if (Array.isArray(payload.checks)) {
      var sigs = {}, have = {}, cks = loadChecks();
      for (var ci = 0; ci < list.length; ci++) sigs[sig(list[ci])] = 1;
      for (var cj = 0; cj < cks.length; cj++) have[checkSig(cks[cj])] = 1;
      for (var ck = 0; ck < payload.checks.length; ck++) {
        var cc = cleanCheck(payload.checks[ck], sigs);
        if (!cc || have[checkSig(cc)] || cks.length >= MAX_CHECKS) continue;
        cc.id = newId();                               /* ids are per-device */
        cks.push(cc); have[checkSig(cc)] = 1; res.checksAdded++;
      }
      if (res.checksAdded) saveChecks(cks);
    }
    if (res.added || res.meRestored) {
      if (!save(list)) return null;                    /* storage blocked: report failure, don't claim a restore */
      renderList(); renderMeToday();
    }
    res.total = list.length;
    return res;
  }
  window.SMPeople = { exportAll: exportAll, importAll: importAll, count: function () { return load().length; }, toast: themeToast };

  /* ---- T4: the Check-a-date panel — "is the 14th alright for this?" ----
     The UI over NEKATH.scoreDay (sprint T3). Everything on-device; the lean is
     a suggestion with its working shown (D1), the place is the CHECK's place,
     not the person's (D2 — travel counts), and detail.score is never shown
     raw. This is the panel version of what a practitioner already does by hand with the
     overlay and the Play button. */
  var LEAN_HEAD = {
    favoured: "Leans favourable. The tradition would pick a day like this for it.",
    mixed: "Mixed. Nothing loud either way. The working below is the whole story.",
    avoided: "The tradition would steer around this one."
  };
  function refreshCheckPeople() {
    var sel = document.getElementById("checkWho"); if (!sel) return;
    var people = load(), cur = sel.value, me = getMe(people);
    if (!people.length) { sel.innerHTML = "<option value=''>save a chart above first</option>"; return; }
    sel.innerHTML = people.map(function (p) {
      return "<option value='" + esc(p.id) + "'>" + esc(p.name) + (isMe(p) ? " (you)" : "") + "</option>";
    }).join("");
    var keep = false;
    for (var i = 0; i < people.length; i++) if (people[i].id === cur) keep = true;
    if (keep) sel.value = cur; else if (me) sel.value = me.id;
  }
  function checkInit() {
    var actSel = document.getElementById("checkAct"), plSel = document.getElementById("checkPlace"),
      go = document.getElementById("checkGo"), whoSel = document.getElementById("checkWho");
    if (!actSel || !plSel || !go || !window.NEKATH || !NEKATH.ACTIVITIES) return;
    var order = ["generic", "marriage", "building", "entry", "business", "contract", "letters", "travel", "naming", "firstfood"];
    actSel.innerHTML = order.map(function (k) {
      return "<option value='" + k + "'>" + esc(NEKATH.ACTIVITIES[k].en) + "</option>";
    }).join("");
    plSel.innerHTML = placeOptionsHtml(false);
    /* default place: your chart's place when it's a preset, else Colombo */
    var me = getMe(load()), key = null;
    if (me) Object.keys(PLACES).forEach(function (k) { if (PLACES[k].name === me.place) key = k; });
    plSel.value = key || "colombo";
    refreshCheckPeople();
    whoSel.addEventListener("focus", refreshCheckPeople);   /* saved people stay fresh */
    go.addEventListener("click", runCheck);
    document.getElementById("checkOut").addEventListener("click", checkRowTap);   /* T5 rows */
    var sv = document.getElementById("checkSaved");
    if (sv) sv.addEventListener("click", savedCheckTap);                           /* T6 strip */
    renderSavedChecks();
  }
  /* one day, fully computed: tz AT that date via the IANA db when the preset
     carries a zone (DST-proof), local-noon jd, then two passes through
     scoreDay — the first finds the litha's anchor instant (local sunrise),
     the second scores WITH the transits computed at that same instant. */
  function dayCheck(c, act, pl, y, mo, d) {
    var utcNoonMs = Date.UTC(y, mo - 1, d, 12, 0, 0);
    var tzMin = pl.zone ? tzOffsetMin(pl.zone, utcNoonMs) : pl.tz;
    if (tzMin == null) tzMin = pl.tz;
    var jd = (utcNoonMs - tzMin * 60000) / 86400000 + 2440587.5;   /* local noon UT */
    if (jd < SM.window.jd0 || jd > SM.window.jd1) return null;     /* off the data window */
    var pre = NEKATH.scoreDay(jd, pl.lat, pl.lon, tzMin, act);
    var tr = transitAspects(c, pre.detail.anchor);
    var s2 = NEKATH.scoreDay(jd, pl.lat, pl.lon, tzMin, act, tr);
    return { jd: jd, tzMin: tzMin, anchor: pre.detail.anchor, s: s2 };
  }
  /* the full single-day read — used verbatim by the one-date check AND by a
     tapped-open row in the range view, so the two can never drift apart */
  function checkDayHtml(p, c, act, pl, day) {
    var s2 = day.s, d = s2.detail;
    var h = "<h3 style='margin:14px 0 4px'>" + esc(p.name) + " \u00b7 " + esc(NEKATH.ACTIVITIES[act].en) +
      " \u00b7 " + dfmt(day.jd) + " \u00b7 " + esc(pl.name) + "</h3>";
    h += "<p><b>" + LEAN_HEAD[s2.lean] + "</b></p>";
    h += "<div class='synlist'>" + s2.reasons.map(function (r) {
      var g = r.dir > 0 ? "+" : r.dir < 0 ? "\u2212" : "\u00b7";
      return "<div class='synrow'><div class='src'><b style='font-family:var(--mono)'>" + g + "</b> " + r.text + "</div></div>";
    }).join("") + "</div>";
    h += "<p class='src'><b>The litha that day:</b> " + esc(d.vara) + ", " + esc(d.tithi.paksha) + " " + esc(d.tithi.name) +
      " (lunar day " + d.tithi.num + "), star " + esc(d.nak) + ", yoga " + esc(d.yoga) + ", karana " + esc(d.karana) +
      ". Sidereal, the frame every litha is printed in.</p>";
    h += "<p><b>Times to dodge that day in " + esc(pl.name) + ":</b> " + s2.windows.map(function (w) {
      return w.en + " <b>" + w.startLocal + "\u2013" + w.endLocal + "</b>" + (w.strong ? " (the heavier one on that weekday)" : "");
    }).join(" \u00b7 ") + ". <span class='si'>" + esc(pl.name) + "'s own clock, anchored to its real sunrise that day.</span></p>";
    var trh = transitRowsHtml(c, day.anchor, true);
    h += "<p style='margin-top:10px'><b>The sky against " + esc(p.name) + "'s chart that day:</b></p>" + trh.html;
    h += "<p class='src'>All of this stays on this phone. A lean is a suggestion with its working shown. The tradition itself runs finer systems than any app; ask the box above if you want the deep read.</p>";
    return h;
  }

  var RANGE_CAP = 90;                     /* days; the hint copy states it */
  var lastRange = null;                   /* {p, c, act, pl, days:[]} for tap-open rows */
  var LEAN_ROW = { favoured: "leans favourable", mixed: "mixed", avoided: "steer around it" };
  function topReason(s2) {                /* the loudest line for the compact row */
    var best = null;
    s2.reasons.forEach(function (r) { if (!best || Math.abs(r.dir) > Math.abs(best.dir)) best = r; });
    return best ? best.text : "";
  }
  function dshort(jd) { return dfmt(jd).slice(0, 6); }   /* "21 Sep" */
  function runRange(p, c, act, pl, m0, m1, out) {
    var start = Date.UTC(+m0[1], +m0[2] - 1, +m0[3]), end = Date.UTC(+m1[1], +m1[2] - 1, +m1[3]);
    var nDays = Math.round((end - start) / 86400000) + 1;
    var capped = nDays > RANGE_CAP;
    if (capped) nDays = RANGE_CAP;
    lastRange = { p: p, c: c, act: act, pl: pl, days: [] };
    out.innerHTML = "<h3 style='margin:14px 0 4px'>" + esc(p.name) + " \u00b7 " + esc(NEKATH.ACTIVITIES[act].en) +
      " \u00b7 " + esc(pl.name) + "</h3>" +
      (capped ? "<p class='src'><b>Capped at " + RANGE_CAP + " days</b>: the sweep runs " + RANGE_CAP + " days from the start date; nothing past that is shown.</p>" : "") +
      "<p class='src' id='checkSummary'>Reading the days\u2026</p><div class='synlist' id='checkRows'></div>" +
      "<p class='src'>Tap a day for the full read. Chronological, a planner reads forward.</p>" + saveRowHtml();
    var rowsEl = document.getElementById("checkRows");
    var i = 0;
    function batch() {                    /* ~12 days per frame: phone-kind, no jank */
      var html = "";
      for (var k = 0; k < 12 && i < nDays; k++, i++) {
        var dt = new Date(start + i * 86400000);
        var day = dayCheck(c, act, pl, dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
        if (!day) continue;
        var ix = lastRange.days.length;
        lastRange.days.push(day);
        html += "<div class='synrow crow' data-ix='" + ix + "' style='cursor:pointer'>" +
          "<div class='syn-h'>" + dshort(day.jd) + " \u00b7 <b>" + LEAN_ROW[day.s.lean] + "</b> " +
          "<span class='src'>" + topReason(day.s) + "</span></div></div>";
      }
      rowsEl.insertAdjacentHTML("beforeend", html);
      if (i < nDays) { requestAnimationFrame(batch); return; }
      /* done: the summary line, in the suggestion register (D1) */
      var fav = [], avo = [];
      lastRange.days.forEach(function (dd) {
        if (dd.s.lean === "favoured") fav.push(dshort(dd.jd));
        if (dd.s.lean === "avoided") avo.push(dshort(dd.jd));
      });
      var sm = document.getElementById("checkSummary");
      if (sm) sm.innerHTML = "<b>The short version:</b> " +
        (fav.length ? "the tradition would favour <b>" + fav.join(", ") + "</b>" : "no day in this stretch stands out as favoured") +
        (avo.length ? "; it would steer around <b>" + avo.join(", ") + "</b>" : "; nothing screams avoid") +
        ". The rest are mixed, tap them for the why.";
      window.smTrack && smTrack("check_range");
    }
    requestAnimationFrame(batch);
  }
  function runCheck() {
    var out = document.getElementById("checkOut"); if (!out) return;
    refreshCheckPeople();
    var who = document.getElementById("checkWho").value,
      act = document.getElementById("checkAct").value,
      ds = document.getElementById("checkDate").value,
      de = document.getElementById("checkDateEnd") ? document.getElementById("checkDateEnd").value : "",
      plKey = document.getElementById("checkPlace").value;
    var people = load(), p = null;
    for (var i = 0; i < people.length; i++) if (people[i].id === who) p = people[i];
    if (!p) { out.innerHTML = "<p class='src'>Save a chart in the People card above first \u2014 a check reads the day against a real chart.</p>"; return; }
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ds || "");
    if (!m) { out.innerHTML = "<p class='src'>Pick a date first.</p>"; return; }
    var pl = PLACES[plKey] || PLACES.colombo;
    var c = chartFor(p);
    var m2 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(de || "");
    if (m2 && de > ds) {
      lastCheckParams = { personSig: sig(p), act: act, ds: ds, de: de, placeKey: plKey };
      runRange(p, c, act, pl, m, m2, out);
      return;
    }
    var day = dayCheck(c, act, pl, +m[1], +m[2], +m[3]);
    if (!day) { out.innerHTML = "<p class='src'>That date is outside the sky data this version carries.</p>"; return; }
    lastRange = null;
    lastCheckParams = { personSig: sig(p), act: act, ds: ds, de: "", placeKey: plKey };
    out.innerHTML = checkDayHtml(p, c, act, pl, day) + saveRowHtml();
    window.smTrack && smTrack("check_run");
  }
  /* T6: the saved-checks strip under the form — re-run without re-typing */
  function checkDesc(c) {
    var people = load(), nm = "";
    for (var i = 0; i < people.length; i++) if (sig(people[i]) === c.personSig) nm = people[i].name;
    return esc(nm || "?") + " \u00b7 " + esc(NEKATH.ACTIVITIES[c.act].en) + " \u00b7 " +
      esc(c.ds) + (c.de ? "\u2013" + esc(c.de) : "") + " \u00b7 " + esc(PLACES[c.placeKey].name);
  }
  function renderSavedChecks() {
    var el = document.getElementById("checkSaved"); if (!el) return;
    var cks = loadChecks();
    if (!cks.length) { el.innerHTML = ""; return; }
    var h = "<p class='hint' style='margin:10px 0 4px'>Saved checks \u2014 on this phone only; they ride along in your chart backup.</p><div class='synlist'>";
    cks.forEach(function (c) {
      h += "<div class='synrow'><div class='syn-h'>" + (c.label ? "<b>" + esc(c.label) + "</b> \u00b7 " : "") +
        checkDesc(c) + " <button class='btn' data-crun='" + esc(c.id) + "' type='button' style='margin-left:6px'>Run again</button>" +
        " <button class='btn' data-cdel='" + esc(c.id) + "' type='button'>\u2715</button></div></div>";
    });
    el.innerHTML = h + "</div>";
  }
  function savedCheckTap(ev) {
    var run = ev.target.getAttribute && ev.target.getAttribute("data-crun");
    var del = ev.target.getAttribute && ev.target.getAttribute("data-cdel");
    if (del) {
      if (!confirm("Delete this saved check? The answer is re-computable any time \u2014 only the saved question goes.")) return;
      saveChecks(loadChecks().filter(function (c) { return c.id !== del; }));
      window.smTrack && smTrack("check_deleted");
      return;
    }
    if (!run) return;
    var c = null;
    loadChecks().forEach(function (x) { if (x.id === run) c = x; });
    if (!c) return;
    refreshCheckPeople();
    var people = load(), pid = "";
    for (var i = 0; i < people.length; i++) if (sig(people[i]) === c.personSig) pid = people[i].id;
    if (!pid) { themeToast("That person's chart is gone \u2014 the check can't run without it."); return; }
    document.getElementById("checkWho").value = pid;
    document.getElementById("checkAct").value = c.act;
    document.getElementById("checkDate").value = c.ds;
    document.getElementById("checkDateEnd").value = c.de || "";
    document.getElementById("checkPlace").value = c.placeKey;
    window.smTrack && smTrack("check_rerun");
    runCheck();
  }
  var lastCheckParams = null;             /* what "Save this check" would store */
  function saveRowHtml() {
    return "<div class='backup' style='margin-top:10px'><input id='checkLabel' placeholder='Label it (optional): sign the lease' maxlength='60' style='flex:1;min-width:0'>" +
      "<button class='btn' id='checkSaveBtn' type='button'>Save this check</button></div>";
  }
  function saveCurrentCheck() {
    if (!lastCheckParams) return;
    var lbl = document.getElementById("checkLabel");
    var cks = loadChecks();
    if (cks.length >= MAX_CHECKS) { themeToast("Saved-check list is full (" + MAX_CHECKS + ") \u2014 delete one first."); return; }
    var rec = { id: newId(), personSig: lastCheckParams.personSig, act: lastCheckParams.act,
      ds: lastCheckParams.ds, de: lastCheckParams.de || "", placeKey: lastCheckParams.placeKey,
      label: lbl && lbl.value ? lbl.value.slice(0, 60) : "", savedAt: Date.now() };
    var dup = false;
    cks.forEach(function (c) { if (checkSig(c) === checkSig(rec)) dup = true; });
    if (!dup) { cks.push(rec); saveChecks(cks); }
    var btn = document.getElementById("checkSaveBtn");
    if (btn) { btn.textContent = dup ? "Already saved" : "Saved \u2713"; btn.disabled = true; }
    window.smTrack && smTrack("check_saved");
  }
  /* tap a range row \u2192 the full read unfolds under it; tap again to close */
  function checkRowTap(ev) {
    if (ev.target && ev.target.id === "checkSaveBtn") { saveCurrentCheck(); return; }
    var row = ev.target.closest(".crow"); if (!row || !lastRange) return;
    var open = row.nextElementSibling;
    if (open && open.className === "cexp") { open.remove(); return; }
    var day = lastRange.days[+row.getAttribute("data-ix")]; if (!day) return;
    var div = document.createElement("div");
    div.className = "cexp";
    div.innerHTML = checkDayHtml(lastRange.p, lastRange.c, lastRange.act, lastRange.pl, day);
    row.after(div);
    window.smTrack && smTrack("check_row_open");
  }

  buildPlaceOptions();      /* fill the place dropdown with the full grouped list */
  checkInit();              /* T4: the Check-a-date panel */
  renderList();
  renderMeToday();          /* greet on load with today's sky over your chart */
  requestDurableStorage();  /* take this origin out of the evictable bucket */
  hydrateFromCache().then(lossCanary);   /* report a lost list only if the cache couldn't put it back */
})();
