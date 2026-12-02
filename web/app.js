/* Star Math Mansplained — v0. Real sidereal-Lahiri positions (window.SKY),
   geocentric star map with log-scaled orbit rings, everything moving at its
   true rate. No mock data anywhere. */
(function () {
  "use strict";
  var SKY = window.SKY;
  /* fail visibly if a data file didn't load, instead of a raw TypeError below */
  if (!SKY || !SKY.bodies || !window.AYAN) {
    var mapEl = document.getElementById("map");
    if (mapEl && mapEl.parentNode) {
      var warn = document.createElement("p");
      warn.style.cssText = "padding:1.2em;text-align:center;opacity:.8";
      warn.textContent = "The sky data didn't load. Check your connection and reload.";
      mapEl.parentNode.replaceChild(warn, mapEl);
    }
    return;
  }

  /* ---------- domain tables ---------- */
  var SIGNS = [
    { en: "Aries", si: "Mesha" }, { en: "Taurus", si: "Vrushabha" },
    { en: "Gemini", si: "Mithuna" }, { en: "Cancer", si: "Kataka" },
    { en: "Leo", si: "Sinha" }, { en: "Virgo", si: "Kanya" },
    { en: "Libra", si: "Thula" }, { en: "Scorpio", si: "Vruschika" },
    { en: "Sagittarius", si: "Dhanu" }, { en: "Capricorn", si: "Makara" },
    { en: "Aquarius", si: "Kumbha" }, { en: "Pisces", si: "Meena" }
  ];
  var NAK = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
    "Punarvasu", "Pushya", "Ashlesha", "Magha", "P.Phalguni", "U.Phalguni",
    "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula",
    "P.Ashadha", "U.Ashadha", "Shravana", "Dhanishtha", "Shatabhisha",
    "P.Bhadrapada", "U.Bhadrapada", "Revati"];

  /* display config per body: colour, dot size, mean orbit size (AU) for the
     log-scaled ring. Classical geocentric order = Moon..Saturn. */
  var STYLE = {
    moon:    { col: "#cfd6ee", sz: 4.5, au: 0.00257 },
    mercury: { col: "#9fb0c9", sz: 3.5, au: 0.387 },
    venus:   { col: "#e6cfa8", sz: 4.5, au: 0.723 },
    sun:     { col: "#f0c877", sz: 6,   au: 1.0 },
    mars:    { col: "#e0705c", sz: 4.5, au: 1.524 },
    jupiter: { col: "#d9b06a", sz: 5.5, au: 5.203 },
    saturn:  { col: "#cbb78d", sz: 5,   au: 9.537 },
    rahu:    { col: "#8f9bc4", sz: 3.5, au: 0.00257 }, /* node: on the Moon's ring */
    ketu:    { col: "#8f9bc4", sz: 3.5, au: 0.00257 },
    chiron:  { col: "#7fc4b8", sz: 3,   au: 13.70 },
    uranus:  { col: "#8fd3e0", sz: 4.5, au: 19.19 },
    neptune: { col: "#6f8fe0", sz: 4.5, au: 30.07 },
    pluto:   { col: "#b09a8a", sz: 3.5, au: 39.48 }
  };

  var GLOSS = {
    moon: "The Moon. They call it <b>Sandu</b>. Fastest thing up there, laps the whole dial in 27 days, which is why it visibly outruns everything when you press play. Their tradition reads it as mood and mind.",
    mercury: "Mercury, <b>Budha</b> to them. Small, quick, never far from the Sun. When it looks like it's moving backwards (\u211e) that's the famous Mercury retrograde. Their tradition files it under speech, thinking and deals.",
    venus: "Venus, or <b>Sikura</b>. The bright morning and evening star. Love, beauty and money in their book. Second fastest of the proper planets.",
    sun: "The Sun, <b>Ravi</b>. Moves about 1\u00b0 a day, and one full lap is literally what a year is. Sits at 1 AU, the yardstick everything else gets measured with. Read as the self, father, authority.",
    mars: "Mars. <b>Kuja</b> when they say it. The red one. Takes 1.9 years a lap, so when it catches something slow the line-up is worth watching. Drive, heat, arguments.",
    jupiter: "Jupiter, <b>Guru</b>. Big and slow: 12 years a lap, about a year per sign. That's why its sign changes are a big deal in their world. Luck, growth, wisdom.",
    saturn: "Saturn. <b>Senasuru</b>, or Shani. Slowest thing on the map: 29 years a lap, 2.5 years a sign. Time, limits, hard lessons. When anything meets Saturn, Saturn barely moved. The other planet did all the work.",
    rahu: "Rahu isn't a planet. It's the point where the Moon's path crosses the Sun's on the way up, which is why it rides the Moon's ring. It always drifts backwards, and eclipses happen when the Sun and Moon meet near it. Their tradition calls it a shadow planet: obsession, ambition.",
    ketu: "Ketu is Rahu's opposite end, the downward crossing, always exactly 180\u00b0 across the sky from it. The other eclipse maker. Detachment, past lives.",
    chiron: "Chiron. A small icy body looping between Saturn and Uranus, 50 years a lap. Not classical Jyotisha, a modern add-on. The wounded healer: the sore spot you end up helping other people with.",
    uranus: "Uranus. Too faint to see without a telescope, so the old traditions never used it. 84 years a lap, 7 in each sign, so a whole generation shares one. Modern reading: sudden change, disruption, the weird stuff.",
    neptune: "Neptune. Also invisible to the naked eye, also not in the classical nine. 165 years a lap. Modern reading: dreams, illusion, blurring the edges of things.",
    pluto: "Pluto. Tiny, far, technically a dwarf planet now, still argued about. 248 years a lap, so it barely moves in a lifetime. Modern reading: power, obsession, deep change you can't undo. Not classical Jyotisha either.",
    rings: "Each body sits on its own ring in true order. Moon closest, Saturn and Chiron out wide. The distances are squashed on a log scale so the outer rings fit on a phone. To scale, Saturn's ring would be about 3,700 times the Moon's. The angles are exact though. Every dot sits at its real position, from the same maths their almanac uses.",
    zodiac: "The outer band is the zodiac: 360\u00b0 split into twelve 30\u00b0 signs. This app runs <b>tropical</b> by default, anchored to the seasons. The dropdown under the map switches the whole app to a sidereal system instead, anchored to the stars: Lahiri (Sri Lankan and most Indian almanacs), KP, Raman or Fagan/Bradley. Tropical and Lahiri sit about 24\u00b0 apart, so a planet can change sign name when you switch. The star-slices follow the selected system too, so the whole chart reads in one frame.",
    naks: "The small ticks are the 27 <b>nakshatras</b>, 13\u00b020\u2032 slices the Moon walks through at roughly one a day. Sri Lankan practice leans on these harder than on the signs. Each one has a name and a reputation.",
    retro: "\u211e means retrograde: the planet looks like it's reversing along the zodiac. Nothing actually reverses. Earth overtakes it, or it overtakes us, and the line of sight swings backwards. Same reason a slower car seems to roll back as you pass it."
  };
  var SIGN_LORD = ["Mars (Kuja)", "Venus (Sikura)", "Mercury (Budha)", "Moon (Sandu)",
    "Sun (Ravi)", "Mercury (Budha)", "Venus (Sikura)", "Mars (Kuja)",
    "Jupiter (Guru)", "Saturn (Senasuru)", "Saturn (Senasuru)", "Jupiter (Guru)"];
  var SIGN_KIND = ["fire", "earth", "air", "water", "fire", "earth", "air", "water", "fire", "earth", "air", "water"];

  /* ---------- zodiac mode: tropical (default) or sidereal ---------- */
  var zmode = localStorage.getItem("sm_zodiac") || "tropical";
  if (zmode === "sidereal") zmode = "lahiri";   /* old two-way toggle value */
  /* sidereal variants + shared math live in astro-core.js (single source) */
  var SID_DELTA = window.SMCore.SID_DELTA, ayanAt = window.SMCore.ayanAt;
  var ZLABEL = { tropical: "TROPICAL", lahiri: "SIDEREAL \u00b7 LAHIRI", kp: "SIDEREAL \u00b7 KP",
    raman: "SIDEREAL \u00b7 RAMAN", fagan: "SIDEREAL \u00b7 FAGAN/BRADLEY" };
  /* display longitude: data is sidereal Lahiri; shift per selected system */
  /* zShift: a transient degrees offset the CANVAS eases through when you switch
     zodiac system, so planets GLIDE ~24° into their new signs instead of
     teleporting. 0 at rest. RENDER-ONLY: it must never enter disp()/dlon — every
     model consumer (tables, sheets, decoder, panchanga, overlays) reads the
     canonical selected-frame longitude, and only gpt() adds the glide. A chart
     opened mid-glide once stored the animated value permanently (audit 2026-07-22 P1). */
  var zShift = 0, zGlide = null;
  function zOffset(jd) { return zmode === "tropical" ? ayanAt(jd) : (SID_DELTA[zmode] || 0); }
  function disp(lon, jd) {
    return (lon + zOffset(jd) + 720) % 360;
  }

  /* ---------- position lookup (interpolate the real grid) ---------- */
  var wrapDiff = window.SMCore.wrapDiff;
  function lonAt(body, jd) { return window.SMCore.lonAt(body, SKY.jd0, jd); }
  function speedAt(body, jd) { /* deg/day, signed */
    return wrapDiff(lonAt(body, jd + 0.5), lonAt(body, jd - 0.5));
  }
  var bodies = SKY.bodies.map(function (b) {
    /* lats MUST ride along: latAt() (and through it every "real gap in the sky"
       rarity verdict) silently degrades to 0 without it — audit 2026-07-07 P1 */
    return { key: b.key, en: b.en, si: b.si, step: b.step, lons: b.lons, lats: b.lats, s: STYLE[b.key] };
  });
  /* Ketu = Rahu + 180, derived not duplicated */
  var rahu = bodies.filter(function (b) { return b.key === "rahu"; })[0];

  function skyAt(jd) {
    var out = [];
    bodies.forEach(function (b) {
      var l = lonAt(b, jd);
      out.push({ key: b.key, en: b.en, si: b.si, lon: l, dlon: disp(l, jd), spd: speedAt(b, jd), s: b.s });
    });
    var rl = lonAt(rahu, jd), rs = speedAt(rahu, jd);
    var kl = (rl + 180) % 360;
    out.push({ key: "ketu", en: "Ketu", si: "Ketu", lon: kl, dlon: disp(kl, jd), spd: rs, s: STYLE.ketu });
    return out;
  }

  /* ---------- time state ---------- */
  function nowJD() { return Date.now() / 86400000 + 2440587.5; }
  function jdToDate(jd) { return new Date((jd - 2440587.5) * 86400000); }
  var simJD = Math.min(Math.max(nowJD(), SKY.jd0), SKY.jd1);
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* PAUSED by default (tester feedback 2026-07-08): the dial opens on NOW and
     stays there; motion is an explicit choice. Auto-play at ½ day/sec drifted
     the app's "today" a month per minute of reading, which poisoned every
     "what's the sky today" answer. */
  var playing = false, speed = 0.5; /* sim days per real second */
  /* has the user deliberately moved off now this session? (scrub/play/feed-jump) */
  var timeMoved = false, hiddenAt = 0;
  var SPEEDS = [0.5, 7, 30], speedIx = 0;
  /* sm:time — the app-wide "the dial's date changed" signal (sprint T0).
     The text panels (Today card, me-today greeting, an open person sheet)
     re-read the view date on it, so the words describe the date the dial is
     actually showing instead of being hardcoded to now. Throttled: scrub and
     play move simJD every frame and the listeners re-render real DOM, so emit
     at most ~2.5×/sec with a guaranteed trailing emit after the last move. */
  var timeEvtLast = 0, timeEvtTimer = null;
  function queueTime() {
    if (timeEvtTimer) return;
    var wait = Math.max(0, 400 - (performance.now() - timeEvtLast));
    timeEvtTimer = setTimeout(function () {
      timeEvtTimer = null; timeEvtLast = performance.now();
      document.dispatchEvent(new Event("sm:time"));
    }, wait);
  }

  /* ---------- canvas ---------- */
  /* load at the TOP, always — browsers restore scroll asynchronously, so pin
     it for the first moments, but stop the instant the user interacts */
  try { history.scrollRestoration = "manual"; } catch (e) {}
  (function pinTop() {
    var userMoved = false;
    ["touchstart", "wheel", "keydown", "pointerdown"].forEach(function (ev) {
      addEventListener(ev, function () { userMoved = true; }, { once: true, passive: true });
    });
    function top() { if (!userMoved) window.scrollTo(0, 0); }
    top();
    addEventListener("load", top);
    addEventListener("pageshow", top);
    [50, 150, 350, 700].forEach(function (ms) { setTimeout(top, ms); });
  })();
  var cv = document.getElementById("map"), ctx = cv.getContext("2d");
  var dpr = Math.min(devicePixelRatio || 1, 2), sz = 0, cx, cy, R, innerR, outerR, bandIn, bandOut;
  var hits = []; /* {x,y,r,type,ix/key} for tap detection */

  var AU_MIN = Math.log10(0.00257), AU_MAX = Math.log10(39.48);
  function ringR(au) {
    var t = (Math.log10(au) - AU_MIN) / (AU_MAX - AU_MIN);
    return innerR + t * (outerR - innerR);
  }
  function pt(lon, r) { var a = lon * Math.PI / 180; return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) }; }
  /* glide-aware point: chart CONTENT (planets, natal dots, angles, spokes)
     rides the zodiac-switch glide; the sign grid stays fixed. zShift lives only
     here and in the nakshatra ring — never in dlon. */
  function gpt(lon, r) { return pt(lon + zShift, r); }

  function resize() {
    var w = cv.parentNode.clientWidth;
    sz = w; cv.width = w * dpr; cv.height = w * dpr;
    cv.style.width = w + "px"; cv.style.height = w + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = cy = w / 2; R = w / 2;
    innerR = R * 0.13; outerR = R * 0.72; bandIn = R * 0.76; bandOut = R * 0.92;
    draw();
  }

  var sel = null; /* {type:'body'|'sign'|'term'|'pair', key/ix/keys} */
  /* when a person's chart is shown on the dial: their planets + the four
     angles (AC/DC/MC/IC). null = the live "today" sky. */
  var chartOverlay = null, chartSrc = null;
  /* THEME PALETTE: the dial reads its colours from CSS variables (kept as rgb
     triplets so it can still vary alpha), so a [data-theme] swap re-tints the
     whole wheel without touching any geometry. Cached here, refreshed on theme
     change; rgba() composes a triplet + an alpha. */
  var TH = {};
  function rgba(trip, a) { return "rgba(" + trip + "," + a + ")"; }
  /* "#rrggbb" pushed toward white (f>0) or black (f<0) — sphere shading */
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), t = f > 0 ? 255 : 0, a = Math.abs(f);
    function ch(v) { return Math.round(v + (t - v) * a); }
    return "rgb(" + ch(n >> 16 & 255) + "," + ch(n >> 8 & 255) + "," + ch(n & 255) + ")";
  }
  /* birth positions render in a contrast colour (dot + label) so they never blur
     into today's coloured planets when the two sit close on a ring */
  var BIRTH_COL, BIRTH_LABEL;
  function loadTheme() {
    var cs = getComputedStyle(document.documentElement);
    function t(name, fb) { var v = cs.getPropertyValue(name).trim(); return v || fb; }
    TH.accent = t("--dial-accent-rgb", "240,200,119");
    TH.accentDeep = t("--dial-accent-deep-rgb", "217,171,82");
    TH.line = t("--dial-line-rgb", "208,218,255");
    TH.label = t("--dial-label-rgb", "170,178,208");
    TH.birth = t("--dial-birth-rgb", "191,140,240");
    TH.birthLabel = t("--dial-birth-label-rgb", "205,168,248");
    TH.aspect = t("--dial-aspect-rgb", "126,214,168");
    TH.ink = t("--dial-ink", "#eef1fb");
    TH.centre = t("--dial-centre", "#6fb0e8");
    TH.accentSolid = "rgb(" + TH.accent + ")";
    TH.light = !!t("--dial-on-light", "");   /* light dial: pale planet dots need a rim */
    BIRTH_COL = rgba(TH.birth, ".85"); BIRTH_LABEL = rgba(TH.birthLabel, ".98");
  }
  loadTheme();
  var ANGLE_GLOSS = {
    ac: "The Ascendant (AC), or lagna: the exact degree of the zodiac rising over the eastern horizon at your birth moment and place. It sets where all the houses start, so it's the backbone of a chart. It depends on the minute and the location, not just the day.",
    dc: "The Descendant (DC). The degree setting in the west, dead opposite the Ascendant. The 'other person' point: relationships, and who you meet halfway.",
    mc: "The Midheaven (MC). The highest point the ecliptic reaches, due south. Public life, career, reputation. What you're known for.",
    ic: "The IC, the bottom of the chart, opposite the MC. The lowest point, due north. Home, family, roots. Where you come from."
  };
  /* discoverability: attract pulse until the first-ever canvas tap */
  /* the pulse is a 60fps repaint until first tap — skipped under reduced motion */
  var hint = reduce ? null : { targets: ["saturn", "jupiter", "mars"], i: 0, t0: 0 };  /* per visit, until first map tap */
  var tourPulseKey = null;
  function selKeys() {
    if (!sel) return [];
    if (sel.type === "body") return [sel.key];
    if (sel.type === "pair") return sel.keys;
    return [];
  }

  function draw() {
    ctx.clearRect(0, 0, sz, sz);
    hits = [];
    /* birth mode shows the person's fixed planets; transit mode + no overlay
       show the live sky (the angles below stay fixed to the person either way) */
    var st = (chartOverlay && !chartOverlay.transit) ? chartOverlay.bodies : skyAt(simJD);

    /* zodiac band */
    for (var s = 0; s < 12; s++) {
      var a0 = s * 30 * Math.PI / 180, a1 = (s + 1) * 30 * Math.PI / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, bandOut, -a1, -a0);
      ctx.arc(cx, cy, bandIn, -a0, -a1, true);
      ctx.closePath();
      var isSel = sel && sel.type === "sign" && sel.ix === s;
      ctx.fillStyle = isSel ? rgba(TH.accentDeep, ".16") : (s % 2 ? rgba(TH.line, ".028") : rgba(TH.line, ".055"));
      ctx.fill();
    }
    /* sign dividers + labels */
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (s = 0; s < 12; s++) {
      var d0 = pt(s * 30, bandIn), d1 = pt(s * 30, bandOut);
      ctx.beginPath(); ctx.moveTo(d0.x, d0.y); ctx.lineTo(d1.x, d1.y);
      ctx.strokeStyle = rgba(TH.line, ".12"); ctx.lineWidth = 1; ctx.stroke();
      var lp = pt(s * 30 + 15, (bandIn + bandOut) / 2);
      var isSel2 = sel && sel.type === "sign" && sel.ix === s;
      ctx.fillStyle = isSel2 ? TH.accentSolid : rgba(TH.label, ".85");
      ctx.font = (isSel2 ? "700 " : "600 ") + Math.max(10, sz * 0.028) + "px system-ui,sans-serif";
      ctx.save(); ctx.translate(lp.x, lp.y);
      var rot = -(s * 30 + 15) * Math.PI / 180 + Math.PI / 2;
      if (s * 30 + 15 > 180) rot += Math.PI; /* keep text upright */
      ctx.rotate(rot);
      var lbl = SIGNS[s].en.slice(0, 3);
      ctx.fillText(lbl, 0, 0);
      /* dotted underline: the app-wide "this opens" cue, same as card text */
      var lw = ctx.measureText(lbl).width;
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = isSel2 ? rgba(TH.accent, ".9") : rgba(TH.accent, ".45");
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-lw / 2, sz * 0.017); ctx.lineTo(lw / 2, sz * 0.017); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      hits.push({ x: lp.x, y: lp.y, r: (bandOut - bandIn) / 2 + 6, type: "sign", ix: s });
    }
    /* nakshatra ticks follow the SELECTED system (expert 2026-07-08: no mixed
       methods) — the 27 divisions sit at multiples of 360/27 in the DISPLAYED
       frame, so a planet drawn at its display longitude lands in the matching
       nakshatra. Lahiri mode has zOffset 0 so it looks unchanged; tropical/KP
       shift the whole nakshatra ring with the signs. */
    var nakOff = zShift;
    ctx.strokeStyle = rgba(TH.line, ".2");
    for (var m = 0; m < 27; m++) {
      var na = (m * 360 / 27 + nakOff) % 360;
      var t1 = pt(na, bandIn), t2 = pt(na, bandIn + (bandOut - bandIn) * 0.28);
      ctx.beginPath(); ctx.moveTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.lineWidth = 1; ctx.stroke();
    }
    /* rings (dedupe moon/rahu/ketu ring) */
    var seen = {};
    st.forEach(function (p) {
      var r = ringR(p.s.au), rk = r.toFixed(1);
      if (seen[rk]) return; seen[rk] = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832);
      var hot = selKeys().some(function (k) { return ringR(STYLE[k].au).toFixed(1) === rk; });
      ctx.strokeStyle = hot ? rgba(TH.accent, ".28") : rgba(TH.line, ".09");
      ctx.lineWidth = 1; ctx.stroke();
    });
    /* live conjunction tethers — any pair within 3° on the dial lights up */
    for (var ci = 0; ci < st.length; ci++) {
      for (var cj = ci + 1; cj < st.length; cj++) {
        var A = st[ci], B = st[cj];
        if (A.key === "rahu" && B.key === "ketu") continue;
        var gap = Math.abs(A.lon - B.lon) % 360; if (gap > 180) gap = 360 - gap;
        if (gap >= 3) continue;
        var w = 1 - gap / 3; /* 0..1 closeness */
        var pa = gpt(A.dlon, ringR(A.s.au)), pb = gpt(B.dlon, ringR(B.s.au));
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = rgba(TH.accent, (0.25 + 0.6 * w));
        ctx.lineWidth = 1 + 1.5 * w; ctx.stroke();
        /* the gap, printed — this is a maths app */
        var mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2;
        ctx.fillStyle = rgba(TH.accent, (0.55 + 0.45 * w));
        ctx.font = "600 " + Math.max(9, sz * 0.023) + "px system-ui,sans-serif";
        ctx.textAlign = mx > cx ? "left" : "right";
        ctx.fillText(gap.toFixed(1) + "°", mx + (mx > cx ? 6 : -6), my);
      }
    }

    /* selection spoke(s) */
    selKeys().forEach(function (k) {
      var sp = st.filter(function (p) { return p.key === k; })[0];
      if (!sp) return;
      var e = gpt(sp.dlon, bandOut);
      var g = ctx.createLinearGradient(cx, cy, e.x, e.y);
      g.addColorStop(0, rgba(TH.accent, "0")); g.addColorStop(1, rgba(TH.accent, ".8"));
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(e.x, e.y);
      ctx.strokeStyle = g; ctx.lineWidth = 1.5; ctx.stroke();
    });
    /* transit mode: the person's NATAL planets, faded + dashed, on the same
       rings — today's bright dot sits next to their birth dot so you see the
       gap. Labelled (inward, so it clears today's outward label) and tappable. */
    if (chartOverlay && chartOverlay.transit) {
      chartOverlay.bodies.forEach(function (b) {
        var gr = ringR(b.s.au), gp = gpt(b.dlon, gr);
        ctx.beginPath(); ctx.arc(gp.x, gp.y, Math.max(3, b.s.sz - 1), 0, 6.2832);
        ctx.setLineDash([2, 2]); ctx.strokeStyle = BIRTH_COL; ctx.lineWidth = 1.6;
        ctx.stroke(); ctx.setLineDash([]);
        var glp = gpt(b.dlon, gr - b.s.sz - 10);           /* inward label, VIOLET = birth */
        ctx.fillStyle = BIRTH_LABEL;
        ctx.font = "600 " + Math.max(8, sz * 0.021) + "px system-ui,sans-serif";
        ctx.textAlign = glp.x > cx + 2 ? "left" : glp.x < cx - 2 ? "right" : "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.en, glp.x, glp.y);
        hits.push({ x: gp.x, y: gp.y, r: Math.max(14, b.s.sz + 8), type: "natal", key: b.key });
      });
    }
    /* bodies */
    st.forEach(function (p) {
      var r = ringR(p.s.au), pp = gpt(p.dlon, r);
      var isSel3 = selKeys().indexOf(p.key) >= 0;
      var isNode = p.key === "rahu" || p.key === "ketu";
      if (isSel3) { ctx.beginPath(); ctx.arc(pp.x, pp.y, p.s.sz + 7, 0, 6.2832); ctx.fillStyle = rgba(TH.accent, ".18"); ctx.fill(); }
      ctx.beginPath();
      if (isNode) { /* nodes drawn hollow — they're points, not planets */
        ctx.arc(pp.x, pp.y, p.s.sz, 0, 6.2832);
        ctx.strokeStyle = TH.light ? rgba(TH.line, ".7") : p.s.col; ctx.lineWidth = 1.5; ctx.stroke();
      } else {
        ctx.arc(pp.x, pp.y, p.s.sz, 0, 6.2832);
        /* sphere, not a flat dot (2026-08-11): highlight up-left, rim shade
           down-right. Gradients are cheap; draw() only runs on change/play. */
        var sg = ctx.createRadialGradient(pp.x - p.s.sz * .38, pp.y - p.s.sz * .38, p.s.sz * .12, pp.x, pp.y, p.s.sz);
        sg.addColorStop(0, shade(p.s.col, .38));
        sg.addColorStop(.65, p.s.col);
        sg.addColorStop(1, shade(p.s.col, -.42));
        ctx.fillStyle = sg; ctx.fill();
        if (p.key === "saturn") {          /* the ring hint, tilted */
          ctx.save(); ctx.translate(pp.x, pp.y); ctx.rotate(-.45);
          ctx.beginPath(); ctx.ellipse(0, 0, p.s.sz * 2.05, p.s.sz * .62, 0, 0, 6.2832);
          ctx.strokeStyle = TH.light ? rgba(TH.line, ".6") : shade(p.s.col, .18);
          ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
        }
        /* on a light dial the pale body colours wash out; ring them in sepia ink */
        if (TH.light) {
          ctx.beginPath(); ctx.arc(pp.x, pp.y, p.s.sz, 0, 6.2832);
          ctx.lineWidth = 1; ctx.strokeStyle = rgba(TH.line, ".55"); ctx.stroke();
        }
      }
      /* labels near the east/west rim used to run off the canvas ("Neptu…" on
         narrow phones): measure, then slide x back inside the square */
      function labelX(x, align, text) {
        var w = ctx.measureText(text).width, pad = 3;
        if (align === "left") return Math.min(x, sz - pad - w);
        if (align === "right") return Math.max(x, pad + w);
        return Math.min(Math.max(x, pad + w / 2), sz - pad - w / 2);
      }
      if (isSel3) {
        ctx.fillStyle = TH.ink; ctx.font = "600 " + Math.max(11, sz * 0.03) + "px system-ui,sans-serif";
        var sAlign = pp.x > cx ? "left" : "right";
        ctx.textAlign = sAlign;
        ctx.fillText(p.en, labelX(pp.x + (pp.x > cx ? 9 : -9), sAlign, p.en), pp.y - 9);
      } else {
        /* always-on name, nudged outward along the spoke */
        var lp = gpt(p.dlon, r + p.s.sz + 11);
        ctx.fillStyle = rgba(TH.label, ".85");
        ctx.font = "500 " + Math.max(9, sz * 0.024) + "px system-ui,sans-serif";
        var aAlign = lp.x > cx + 2 ? "left" : lp.x < cx - 2 ? "right" : "center";
        ctx.textAlign = aAlign;
        ctx.fillText(p.en, labelX(lp.x, aAlign, p.en), lp.y);
      }
      hits.push({ x: pp.x, y: pp.y, r: Math.max(16, p.s.sz + 10), type: "body", key: p.key });
    });
    /* attract / tour pulse — a soft expanding 'tap me' ring (not over a chart) */
    var pulseKey = chartOverlay ? null : (tourPulseKey || (hint && hint.targets[hint.i]));
    if (pulseKey) {
      var tp = st.filter(function (q) { return q.key === pulseKey; })[0];
      if (tp) {
        var ppp = gpt(tp.dlon, ringR(tp.s.au));
        var ph = (performance.now() % 1600) / 1600;
        ctx.beginPath(); ctx.arc(ppp.x, ppp.y, 8 + ph * 20, 0, 6.2832);
        ctx.strokeStyle = rgba(TH.accent, (0.85 * (1 - ph))); ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = rgba(TH.accent, ".95"); ctx.font = "600 11px system-ui,sans-serif";
        ctx.textAlign = "center"; ctx.fillText("tap me", ppp.x, ppp.y - 26);
      }
    }
    /* Earth */
    ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, 6.2832); ctx.fillStyle = TH.centre; ctx.fill();
    ctx.fillStyle = rgba(TH.label, ".8"); ctx.font = "10px system-ui,sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Earth", cx, cy + 16);
    var ew = ctx.measureText("Earth").width;
    ctx.setLineDash([2, 3]); ctx.strokeStyle = rgba(TH.accent, ".45"); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - ew / 2, cy + 22); ctx.lineTo(cx + ew / 2, cy + 22); ctx.stroke();
    ctx.setLineDash([]);
    hits.push({ x: cx, y: cy, r: 18, type: "term", key: "rings" });

    /* the four angles (AC/DC horizon axis, MC/IC meridian axis) of the shown
       chart — radial spokes, AC & MC solid, DC & IC dashed */
    if (chartOverlay) {
      chartOverlay.angles.forEach(function (ang) {
        var solid = ang.key === "ac" || ang.key === "mc";
        var p1 = gpt(ang.lon, innerR), p2 = gpt(ang.lon, bandIn);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = rgba(TH.aspect, (solid ? ".75" : ".42"));
        ctx.lineWidth = solid ? 2 : 1;
        if (!solid) ctx.setLineDash([4, 4]);
        ctx.stroke(); ctx.setLineDash([]);
        var lp = gpt(ang.lon, bandIn - 13);
        ctx.fillStyle = rgba(TH.aspect, ".95");
        ctx.font = "700 " + Math.max(10, sz * 0.026) + "px system-ui,sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(ang.label, lp.x, lp.y);
        hits.push({ x: lp.x, y: lp.y, r: 13, type: "angle", key: ang.key });
      });
    }
  }

  /* ---------- tap handling ---------- */
  var trayTimer = null;
  function explain(title, html, opts) {
    var tray = document.getElementById("tray");
    document.getElementById("trayTitle").textContent = title;
    document.getElementById("trayText").innerHTML = html;
    tray.scrollTop = 0;                                 /* every open starts at the top */
    var o = document.getElementById("decodeOut");
    if (o) o.classList.remove("show");
    tray.classList.add("show");
    if (trayTimer) clearTimeout(trayTimer);
    /* rich, scrollable sheets stay put (you're reading); short glosses self-fade */
    if (!(opts && opts.sticky)) trayTimer = setTimeout(window.closeTray, 20000);
  }
  window.closeTray = function () {
    document.getElementById("tray").classList.remove("show");
    sel = null; draw();
  };
  /* listener, not an inline onclick attribute (CSP hygiene, audit 2026-07-09) */
  var trayX = document.getElementById("trayClose");
  if (trayX) trayX.addEventListener("click", window.closeTray);
  /* keyboard access to the dial itself (audit a11y): focus it, arrow between
     planets, Enter/Space opens the same sheet a tap would. Mirrors the numbers
     table but on the visual the app is built around. */
  var kbIx = -1;
  function showBody(key) {
    sel = { type: "body", key: key };
    var inChart = chartOverlay && !chartOverlay.transit;
    var p = (inChart ? chartOverlay.bodies : skyAt(simJD)).filter(function (q) { return q.key === key; })[0];
    if (p) explain(p.en + " (" + p.si + ")", bodySheetHtml(p, inChart ? "birth" : "today"), { sticky: true });
    draw(); syncTable();
  }
  cv.addEventListener("keydown", function (ev) {
    var list = (chartOverlay && !chartOverlay.transit) ? chartOverlay.bodies : skyAt(simJD);
    if (!list.length) return;
    if (ev.key === "ArrowRight" || ev.key === "ArrowDown") { kbIx = (kbIx + 1) % list.length; }
    else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") { kbIx = (kbIx - 1 + list.length) % list.length; }
    else if (ev.key === "Enter" || ev.key === " ") {
      if (kbIx >= 0) { ev.preventDefault(); showBody(list[kbIx].key); }
      return;
    } else return;
    ev.preventDefault();
    if (hint) hint = null;
    sel = { type: "body", key: list[kbIx].key };   /* highlight the focused planet */
    draw(); syncTable();
  });
  cv.addEventListener("click", function (ev) {
    if (hint) hint = null;   /* pulse done for this visit; banner stays on its own timer */
    var b = cv.getBoundingClientRect();
    var x = ev.clientX - b.left, y = ev.clientY - b.top, best = null, bd = 1e9;
    hits.forEach(function (h) {
      var d = Math.hypot(h.x - x, h.y - y);
      if (d < h.r && d < bd) { bd = d; best = h; }
    });
    if (!best) { window.closeTray(); return; }
    if (best.type === "angle") {
      sel = null;
      var al = { ac: "Ascendant (AC)", dc: "Descendant (DC)", mc: "Midheaven (MC)", ic: "IC (root)" }[best.key];
      explain(al, "<p>" + ANGLE_GLOSS[best.key] + "</p>");
    } else if (best.type === "natal") {
      sel = null;
      var nb = chartOverlay.bodies.filter(function (q) { return q.key === best.key; })[0];
      var todayB = skyAt(simJD).filter(function (q) { return q.key === best.key; })[0];
      explain(nb.en + " (" + nb.si + "): birth vs now", natalSheetHtml(nb, todayB), { sticky: true });
    } else if (best.type === "body") {
      sel = { type: "body", key: best.key };
      var inChart = chartOverlay && !chartOverlay.transit;
      var src = inChart ? chartOverlay.bodies : skyAt(simJD);
      var p = src.filter(function (q) { return q.key === best.key; })[0];
      explain(p.en + " (" + p.si + ")", bodySheetHtml(p, inChart ? "birth" : "today"), { sticky: true });
    } else if (best.type === "sign") {
      sel = { type: "sign", ix: best.ix };
      var g = SIGNS[best.ix];
      explain(g.en + " (" + g.si + ")",
        "<img class='tray-art' src='img/signs/" + g.en.toLowerCase() + ".webp' alt='' loading='lazy'>" +
        "<p>One of the 12 signs. 30° of the sky, " + (best.ix * 30) + "° to " + ((best.ix + 1) * 30) +
        "° on the " + zmode + " dial. A " + SIGN_KIND[best.ix] + " sign, ruled by " + SIGN_LORD[best.ix] +
        ". When they say a planet is \"in " + g.si + "\", they mean it's inside this wedge." +
        "<br><span class='pos'>Tap the zodiac ring itself to learn what the band is.</span></p>");
    } else {
      sel = null;
      explain("The rings (and Earth)",
        "<img class='tray-art' src='img/planets/earth.webp' alt='' loading='lazy'>" +
        "<p>" + GLOSS.rings + "</p>");
    }
    draw(); syncTable();
  });

  /* ---------- readout table ---------- */
  function fmtPos(p) {
    var L = (p.dlon != null ? p.dlon : p.lon);
    var sg = SIGNS[Math.floor(L / 30)];
    /* round to whole minutes FIRST, then split — rounding after splitting could
       print 12°60′ instead of 13°00′ (and 29°60′ Pisces instead of 0°00′ Aries,
       so re-derive the sign from the rounded value too) */
    var mins = Math.round((L % 30) * 60);
    if (mins >= 1800) { mins = 0; sg = SIGNS[(Math.floor(L / 30) + 1) % 12]; }
    return Math.floor(mins / 60) + "°" + String(mins % 60).padStart(2, "0") + "′ " +
      sg.en + " (" + sg.si + ")";
  }
  function nakOf(lon) {
    /* nakshatra of a longitude in whatever frame the caller passes. Callers now
       pass the DISPLAY longitude, so nakshatra/dasha/dignities follow the selected
       system (expert: no mixed methods). Lahiri mode -> the litha's nakshatra. */
    lon = ((lon % 360) + 360) % 360;
    var span = 360 / 27, i = Math.floor(lon / span);
    return NAK[i] + " p" + (Math.floor((lon % span) / (span / 4)) + 1);
  }

  /* ---------- rich tap sheet: position depth + every angle to everything ----------
     Owner's ask: tapping a planet should say which sign + degree it's in and what
     that means (degree theory), then list every major angle it makes to the rest of
     what's on the dial (not just conjunctions), read for BOTH bodies. Works on the
     live sky, on a birth chart, and on a transit overlay. */
  var ANGLE_SHORT = { ac: "AC (rising)", dc: "DC (setting)", mc: "MC (career)", ic: "IC (roots)" };
  var esc = window.SMCore.esc;   /* shared: astro-core.js */
  function anglePts() {
    return chartOverlay ? chartOverlay.angles.map(function (a) {
      return { key: a.key, en: ANGLE_SHORT[a.key] || a.label, lon: a.lon };
    }) : [];
  }
  function ghostPts() {   /* a shown chart's own planets (birth or natal ghosts) */
    return chartOverlay ? chartOverlay.bodies.map(function (b) {
      return { key: b.key, en: b.en, lon: b.dlon };
    }) : [];
  }
  function livePts(jd) {  /* today's sky */
    return skyAt(jd == null ? simJD : jd).map(function (b) {
      return { key: b.key, en: b.en, lon: b.dlon };
    });
  }
  function aspectSection(title, focus, pts, orb, emptyMsg, skipKey) {
    var L = window.SMLore; if (!L) return "";
    var hits = L.aspectsFrom(focus, pts, orb, skipKey).slice(0, 6);
    var h = "<div class='sec-h'>" + title + "</div>";
    if (!hits.length) return h + "<div class='quiet'>" + emptyMsg + "</div>";
    hits.forEach(function (x) {
      var lines = L.mutualLines(x.asp[0], focus.key, focus.en, x.o.key, x.o.en);
      h += "<div class='arow'><div class='ah'><span class='ag'>" + x.asp[1] + " " + x.asp[2] +
        "</span> with <b>" + x.o.en + "</b> <span class='kk'>±" + x.orb.toFixed(1) + "°</span></div>" +
        "<div class='an'>" + x.asp[3] + "</div>" +
        "<div class='an'>" + lines[0] + "</div><div class='an'>" + lines[1] + "</div></div>";
    });
    return h;
  }
  function nakInfoHtml(sidLon) {
    if (!window.NAK_DATA) return "";
    var lon = ((sidLon % 360) + 360) % 360, i = Math.floor(lon / (360 / 27));
    var d = window.NAK_DATA[i]; if (!d) return "";
    var star = d.star ? ", marked by " + d.star.split(/[;(]/)[0].trim() : "";
    return "<div class='dl'><b>" + NAK[i] + "</b>: deity " + d.deity.split("(")[0].trim() +
      " (" + d.gana + ", ruled by " + d.ruler + ")" + star + ". " + d.nature + "</div>";
  }
  function degreeLoreHtml(p) {
    var L = window.SMLore; if (!L) return "";
    var sid = p.lon, disp = (p.dlon != null ? p.dlon : p.lon);
    var nav = SIGNS[L.navamsaIndex(disp)], av = L.avastha(disp), dt = L.degreeTheory(disp), dtS = SIGNS[dt.signIx];
    var h = "<div class='sec-h'>Where it sits</div>";
    h += "<div class='dl'><b>" + fmtPos(p) + "</b> · nakshatra <b>" + nakOf(disp) + "</b></div>";
    h += nakInfoHtml(disp);
    h += "<div class='dl'>Navamsa (D9) sign <b>" + nav.en + "</b>. The ninth-harmonic chart Sri Lankan readers check for marriage, and for whether a planet actually delivers what its sign promises.</div>";
    h += "<div class='dl'>By its degree in the sign it's in the <b>" + av.name + "</b> state, " + av.note + ".</div>";
    if (L.gandanta(disp)) h += "<div class='dl flag'><b>Gandanta.</b> Sitting right on a water-to-fire knot, the junction the tradition treats as a karmic snag. Intense, and unsteady until it settles.</div>";
    if (L.anaretic(disp)) h += "<div class='dl flag'><b>29th degree.</b> The anaretic, or crisis, degree: a now-or-never, finish-the-lesson charge.</div>";
    else if (L.freshDegree(disp)) h += "<div class='dl flag'><b>0° of the sign.</b> A raw ingress, fresh and untested in this sign.</div>";
    h += "<div class='dl'>In the modern ‘degree theory’ doing the rounds online, " + dt.deg + "° counts as a <b>" + dtS.en + "</b> degree, adding a " + dt.vibe + " tint on top of the sign it's actually in.</div>";
    return h;
  }
  /* body portraits (image-2 art, 2026-08-11): whitelist of shipped files, so a
     future body without art degrades to the plain sheet, never a broken img */
  var ART = { sun: 1, moon: 1, mercury: 1, venus: 1, mars: 1, jupiter: 1, saturn: 1,
              rahu: 1, ketu: 1, chiron: 1, uranus: 1, neptune: 1, pluto: 1 };
  function bodySheetHtml(p, mode) {   /* mode: "today" (live/transit) or "birth" */
    var where = mode === "birth" ? "In this chart" : "Right now on the dial";
    var h = ART[p.key] ? "<img class='tray-art' src='img/planets/" + p.key + ".webp' alt='' loading='lazy'>" : "";
    h += "<p>" + GLOSS[p.key] + "</p>";
    h += "<p class='pos'>" + where + ": <b>" + fmtPos(p) + "</b>" + (p.spd < 0 ? " · moving backwards ℞" : "") + "</p>";
    h += degreeLoreHtml(p);
    var focus = { key: p.key, en: p.en, lon: (p.dlon != null ? p.dlon : p.lon) };
    if (mode === "birth") {
      h += aspectSection("Angles it makes in this chart", focus, ghostPts().concat(anglePts()), 3,
        "No major angle to the rest of the chart. A bit of a loner here.");
    } else {
      h += aspectSection("What it's touching right now", focus, livePts(), 3,
        "No tight angle to another body right now. A quiet spot on the dial.");
      if (chartOverlay && chartOverlay.transit) {
        var who = chartOverlay.label ? esc(chartOverlay.label) + "'s" : "the";
        h += aspectSection("Against " + who + " birth chart", focus, ghostPts().concat(anglePts()), 3,
          "Not touching any of " + who + " birth points right now.", null);
      }
    }
    h += "<div class='quiet' style='margin-top:13px'>Ask the box up top for the deep version in plain words.</div>";
    return h;
  }
  function natalSheetHtml(nb, todayB) {   /* a birth ghost tapped in transit mode */
    var who = chartOverlay && chartOverlay.label ? esc(chartOverlay.label) + "'s" : "the";
    var h = "<p>The dotted ring is where <b>" + nb.en + "</b> sat in " + who + " birth chart: <b>" + fmtPos(nb) + "</b>.</p>";
    if (todayB) h += "<p class='pos'>In the sky right now it's at <b>" + fmtPos(todayB) +
      "</b>. The gap between the two is a <b>transit</b>: today's sky touching a birth position.</p>";
    h += degreeLoreHtml(nb);
    var focus = { key: nb.key, en: nb.en, lon: nb.dlon };
    h += aspectSection("Angles it makes in " + who + " birth chart", focus, ghostPts().concat(anglePts()), 3,
      "No major angle to the rest of the chart.");
    h += aspectSection("Today's sky touching it", focus, livePts(), 3,
      "Nothing from today's sky within orb of it.", null);
    return h;
  }

  function syncTable() {
    var st = (chartOverlay && !chartOverlay.transit) ? chartOverlay.bodies : skyAt(simJD), rows = "";
    st.forEach(function (p) {
      var retro = p.spd < 0;
      rows += "<tr data-k='" + p.key + "'" + (selKeys().indexOf(p.key) >= 0 ? " class='sel'" : "") + ">" +
        "<td>" + p.en + " <span class='si'>(" + p.si + ")</span></td>" +
        "<td class='num'>" + fmtPos(p) + "</td>" +
        "<td class='num'>" + nakOf(p.dlon) + "</td>" +
        "<td class='num'>" + (p.spd >= 0 ? "+" : "") + p.spd.toFixed(2) + "°/d" +
        (retro ? " <b class='rx'>℞</b>" : "") + "</td></tr>";
    });
    document.getElementById("tbody").innerHTML = rows;
  }
  document.getElementById("tbody").addEventListener("click", function (ev) {
    var tr = ev.target.closest("tr"); if (!tr) return;
    var k = tr.getAttribute("data-k");
    sel = { type: "body", key: k };
    var inChart = chartOverlay && !chartOverlay.transit;
    var src = inChart ? chartOverlay.bodies : skyAt(simJD);
    var p = src.filter(function (q) { return q.key === k; })[0];
    explain(p.en + " (" + p.si + ")", bodySheetHtml(p, inChart ? "birth" : "today"), { sticky: true });
    draw(); syncTable();
  });

  /* ---------- controls ---------- */
  var dateEl = document.getElementById("dateRead"),
    slider = document.getElementById("scrub"),
    playBtn = document.getElementById("play"),
    spdBtn = document.getElementById("spd");
  /* a static birth chart has no clock — freeze the time controls so it can't
     look "stuck" (planets frozen while the date ticks on). Transit + live sky
     keep the controls live. */
  var frozen = false;
  function setFrozen(on, label) {
    frozen = on;
    var nowb = document.getElementById("now"), jmp = document.getElementById("jump");
    if (on) {
      playing = false; playBtn.textContent = "▸ Play";
      playBtn.disabled = slider.disabled = true; if (nowb) nowb.disabled = true; if (jmp) jmp.disabled = true;
      playBtn.style.opacity = slider.style.opacity = "0.4"; if (nowb) nowb.style.opacity = "0.4"; if (jmp) jmp.style.opacity = "0.4";
      dateEl.textContent = "Birth chart" + (label ? " · " + label : "");
    } else {
      playBtn.disabled = slider.disabled = false; if (nowb) nowb.disabled = false; if (jmp) { jmp.disabled = false; jmp.style.opacity = ""; }
      playBtn.style.opacity = slider.style.opacity = ""; if (nowb) nowb.style.opacity = "";
      syncDate();
      /* the full grid may have landed while a birth chart had time frozen; the
         stored date-jump wish would otherwise be skipped forever (audit 2026-07-22) */
      if (pendingJumpJD != null) applyJump(pendingJumpJD);
    }
  }
  function syncDate() {
    if (frozen) return;
    var d = jdToDate(simJD);
    dateEl.textContent = d.toUTCString().slice(0, 22) + " UT";
    slider.value = Math.round(+slider.max * (simJD - SKY.jd0) / (SKY.jd1 - SKY.jd0));
  }
  slider.addEventListener("input", function () {
    simJD = SKY.jd0 + (SKY.jd1 - SKY.jd0) * slider.value / (+slider.max || 1000);
    playing = false; playBtn.textContent = "▸ Play";
    timeMoved = true;
    queueTime();
    tick(true);
  });
  playBtn.addEventListener("click", function () {
    playing = !playing;
    playBtn.textContent = playing ? "❚❚ Pause" : "▸ Play";
    if (playing) {
      timeMoved = true; window.smTrack && smTrack("play_pressed");
      /* tester 2026-08-11: with the controls at the top of the viewport you
         could press Play and never see the sky move — bring the dial back */
      cv.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
  spdBtn.addEventListener("click", function () {
    speedIx = (speedIx + 1) % SPEEDS.length; speed = SPEEDS[speedIx];
    spdBtn.textContent = speed === 0.5 ? "\u00bd day/sec" : speed + " days/sec";
  });
  document.getElementById("now").addEventListener("click", function () {
    simJD = Math.min(Math.max(nowJD(), SKY.jd0), SKY.jd1);
    timeMoved = false;                                  /* back on the real clock */
    queueTime();
    tick(true);
  });
  /* jump straight to a date (tester ask 2026-07-09: planning ahead meant scrubbing
     blind). Native date picker; lands at noon UT that day, clamped to the data window.
     COLD-BOOT case (audit 2026-07-10): before the full 1900-2100 grid finishes its
     lazy load, the window is only the core slice — a jump beyond it clamps to the
     boundary. Remember the wish and re-apply the exact date once the grid widens. */
  var jumpEl = document.getElementById("jump"), pendingJumpJD = null;
  function applyJump(jd) {
    simJD = Math.min(Math.max(jd, SKY.jd0), SKY.jd1);
    pendingJumpJD = (jd < SKY.jd0 || jd > SKY.jd1) ? jd : null;   /* clamped: keep the wish */
    timeMoved = true; playing = false; playBtn.textContent = "▸ Play";
    queueTime();
    tick(true);
  }
  /* SECOND-PICK BUG (domain expert report, 2026-08-06): with only a `change` listener
     and the input keeping its value, re-picking the SAME date after play/scrub
     moved time on fired no event at all (a value that doesn't change never
     fires change), and some mobile pickers only fire change on blur. So:
     listen to input AND change (deduped, one pick applies once), and treat the
     field as a "jump to…" TRIGGER, not a display — it self-clears shortly
     after applying (and on blur), so every future pick is a value change and
     fires. #dateRead beside it is the date display; the field needs no memory. */
  var lastJumpVal = "", jumpClrTimer = null;
  function clearJump() {
    if (jumpClrTimer) { clearTimeout(jumpClrTimer); jumpClrTimer = null; }
    if (jumpEl) jumpEl.value = "";
    lastJumpVal = "";
  }
  function onJumpPick() {
    var v = jumpEl.value || "";
    if (v === lastJumpVal) return;                     /* input+change double-fire */
    lastJumpVal = v;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!m) return;
    applyJump(Date.UTC(+m[1], +m[2] - 1, +m[3], 12, 0, 0) / 86400000 + 2440587.5);
    window.smTrack && smTrack("date_jump");
    if (jumpClrTimer) clearTimeout(jumpClrTimer);
    jumpClrTimer = setTimeout(clearJump, 400);
  }
  if (jumpEl) {
    jumpEl.addEventListener("input", onJumpPick);
    jumpEl.addEventListener("change", onJumpPick);
    jumpEl.addEventListener("blur", clearJump);
  }
  document.addEventListener("sm:skyfull", function () {
    if (pendingJumpJD != null && !frozen) applyJump(pendingJumpJD);
  });
  /* any other deliberate time move cancels the stored wish */
  slider.addEventListener("input", function () { pendingJumpJD = null; });
  document.getElementById("now").addEventListener("click", function () { pendingJumpJD = null; });

  /* ---------- main loop ---------- */
  var last = null;
  function tick(force) {
    var t = performance.now();
    if (playing && last !== null) {
      simJD += speed * (t - last) / 1000;
      if (simJD > SKY.jd1) { simJD = SKY.jd1; playing = false; playBtn.textContent = "▸ Play"; }
      queueTime();                       /* panels follow play (throttled) */
    }
    last = t;
    if (zGlide) {                                   /* ease the zodiac-switch shift to 0 */
      var e = (t - zGlide.t0) / zGlide.dur;
      if (e >= 1) { zShift = 0; zGlide = null; }
      else { zShift = zGlide.from * Math.pow(1 - e, 3); }   /* easeOutCubic toward 0 */
      force = true;
    }
    if (hint && performance.now() - hint.t0 > 4000) { hint.i = (hint.i + 1) % hint.targets.length; hint.t0 = performance.now(); }
    if (playing || force || hint || tourPulseKey) { draw(); if (playing || force) { syncTable(); syncDate(); } }
    requestAnimationFrame(tick);
  }

  /* ---------- visual theme (chrome + dial re-tint; no math/copy change) ---------- */
  var theme = localStorage.getItem("sm_theme") || "cosmic";
  var thSel = document.getElementById("theme");
  function applyTheme(name, userSet) {
    theme = name;
    if (name === "cosmic") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", name);
    localStorage.setItem("sm_theme", name);
    if (userSet) localStorage.setItem("sm_theme_userset", "1");   /* a manual pick stops auto-suggest */
    if (thSel) thSel.value = name;
    if (window.smTrack) smTrack("theme_" + name + (userSet ? "" : "_auto"));
    loadTheme();                                      /* re-read the dial palette */
    draw();                                           /* repaint the wheel now */
    document.dispatchEvent(new Event("sm:theme"));    /* starfield + other views re-tint */
  }
  /* element -> theme: air=Cosmic sky, water=Tide, earth=Grove, fire=Ember */
  var ELEMENT_THEME = { fire: "ember", earth: "grove", air: "cosmic", water: "tide" };
  window.SMTheme = {
    apply: applyTheme,
    current: function () { return theme; },
    userSet: function () { return !!localStorage.getItem("sm_theme_userset"); },
    forElement: function (el) { return ELEMENT_THEME[el] || "cosmic"; },
    label: function (name) { return ({ cosmic: "Cosmic", litha: "Litha", tide: "Tide", grove: "Grove", ember: "Ember" })[name] || name; }
  };
  if (thSel) {
    /* the FOUC guard in <head> already set data-theme; mirror it into the control */
    if (theme !== "cosmic") document.documentElement.setAttribute("data-theme", theme);
    thSel.value = theme;
    thSel.addEventListener("change", function () { applyTheme(thSel.value, true); });
  }

  var zSel = document.getElementById("zmode");
  function syncZ() {
    zSel.value = zmode;
    document.getElementById("liveBadge").textContent = ZLABEL[zmode] + " \u00b7 REAL DATA";
  }
  zSel.addEventListener("change", function () {
    var oldOff = zOffset(simJD);                    /* offset in the OLD frame */
    zmode = zSel.value;
    if (window.smTrack) smTrack("zmode_" + zmode);
    localStorage.setItem("sm_zodiac", zmode);
    buildOverlay();                                 /* re-convert a shown chart to the new system */
    syncZ(); syncTable();
    if (window.onZodiacChange) window.onZodiacChange();
    /* Today card (Moon's sign) + Sky diary (ingress sign names/dates) are drawn
       in the active frame too; refresh them so a switch doesn't leave them in the
       old zodiac until the next focus/timer tick (audit P2). Decoupled via event
       so script-load order can't clobber the handler. */
    document.dispatchEvent(new Event("sm:zodiac"));
    /* an OPEN planet tap-sheet quotes positions in the OLD frame — refresh it in
       place so it doesn't lie until you re-tap (audit P4). Sheet text can't
       glide, so it snaps to the new frame while the dial slides. */
    if (sel && sel.type === "body") {
      var trayEl = document.getElementById("tray");
      if (trayEl && trayEl.classList.contains("show")) {
        var inCh = chartOverlay && !chartOverlay.transit;
        var rp = (inCh ? chartOverlay.bodies : skyAt(simJD)).filter(function (q) { return q.key === sel.key; })[0];
        if (rp) explain(rp.en + " (" + rp.si + ")", bodySheetHtml(rp, inCh ? "birth" : "today"), { sticky: true });
      }
    }
    /* GLIDE: hold the planets at their old-frame positions, then ease the whole
       wheel into the new frame so you watch them slide ~24° into their new signs */
    var delta = ((oldOff - zOffset(simJD) + 540) % 360) - 180;
    if (reduce || Math.abs(delta) < 0.05) { zShift = 0; zGlide = null; draw(); }
    else { zShift = delta; zGlide = { from: delta, t0: performance.now(), dur: 560 }; draw(); }
  });
  syncZ();
  document.getElementById("srcNote").textContent =
    "Real data: " + SKY.source + " · ayanāṁśa " + SKY.ayanamsa_2026.toFixed(4) + "° (2026-01-01)";
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
  resize();
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    /* resume = a fresh look at the sky: snap to now if the dial wasn't
       deliberately parked, or if they've been away long enough (30 min) that
       this is really a new visit */
    if (frozen || playing) return;
    if (!timeMoved || (hiddenAt && Date.now() - hiddenAt > 1800000)) {
      simJD = Math.min(Math.max(nowJD(), SKY.jd0), SKY.jd1);
      timeMoved = false;
      queueTime();
      draw(); syncTable(); syncDate();
    }
  });
  syncTable(); syncDate();
  requestAnimationFrame(tick);

  /* term chips under the map */
  document.querySelectorAll("[data-term]").forEach(function (el) {
    el.addEventListener("click", function () {
      sel = null; draw();
      explain(el.textContent, "<p>" + GLOSS[el.getAttribute("data-term")] + "</p>");
    });
  });

  /* build the dial overlay from the stored sidereal chart, in the current
     zodiac mode (so switching systems re-converts a shown chart too) */
  function buildOverlay() {
    if (!chartSrc) { chartOverlay = null; return; }
    var jd = chartSrc.jd, ob = [];
    chartSrc.bodies.forEach(function (b) {
      var s = STYLE[b.key]; if (!s) return;      /* only bodies that live on a ring */
      ob.push({ key: b.key, en: b.en, si: b.si, lon: b.sidLon, dlon: disp(b.sidLon, jd), spd: 0, s: s });
    });
    var A = chartSrc.ascSid, M = chartSrc.mcSid;
    chartOverlay = {
      bodies: ob, transit: !!chartSrc.transit, label: chartSrc.label || "",
      angles: [
        { key: "ac", label: "AC", lon: disp(A, jd) },
        { key: "dc", label: "DC", lon: disp((A + 180) % 360, jd) },
        { key: "mc", label: "MC", lon: disp(M, jd) },
        { key: "ic", label: "IC", lon: disp((M + 180) % 360, jd) }
      ]
    };
  }

  /* small API for the decoder layer */
  window.SM = {
    skyAt: skyAt, fmtPos: fmtPos, nakOf: nakOf, GLOSS: GLOSS, SIGNS: SIGNS,
    wrapDiff: wrapDiff,
    getJD: function () { return simJD; },
    bodyAt: function (key, jd) {
      return skyAt(jd == null ? simJD : jd).filter(function (p) { return p.key === key; })[0];
    },
    latAt: function (key, jd) {
      jd = jd == null ? simJD : jd;
      if (key === "rahu" || key === "ketu") return 0;
      var b = bodies.filter(function (x) { return x.key === key; })[0];
      if (!b.lats) return 0;
      var i = (jd - SKY.jd0) / b.step, n = b.lats.length;
      if (i <= 0) return b.lats[0];
      if (i >= n - 1) return b.lats[n - 1];
      var k = Math.floor(i), f = i - k;
      return b.lats[k] + (b.lats[k + 1] - b.lats[k]) * f;
    },
    select: function (s) { sel = s; draw(); syncTable(); },
    /* put a person's chart on the dial. src = {bodies:[{key,en,si,sidLon}],
       ascSid, mcSid, jd, transit}. transit:true keeps the live sky but pins
       their angles; transit:false shows their birth planets, static. */
    showChart: function (src) {
      chartSrc = src; buildOverlay();
      setFrozen(!src.transit, src.label);   /* birth chart = frozen; transit = live controls */
      sel = null; draw(); syncTable();
    },
    showToday: function () { chartSrc = null; chartOverlay = null; setFrozen(false); sel = null; draw(); syncTable(); },
    /* read-only: what the dial is showing, so Share can caption honestly
       (a shared birth chart used to be labelled "the real sky", 2026-07-09) */
    dialView: function () { return chartSrc ? { name: chartSrc.label || "", transit: !!chartSrc.transit, jd: chartSrc.jd } : null; },
    setJD: function (jd) {
      simJD = Math.min(Math.max(jd, SKY.jd0), SKY.jd1);
      pendingJumpJD = null;   /* a deliberate time move cancels a stored date-jump wish */
      playing = false; playBtn.textContent = "▸ Play";
      timeMoved = true;
      queueTime();
      draw(); syncTable(); syncDate();
    },
    nowJD: nowJD,
    zmode: function () { return zmode; },
    zlabel: function () { return ZLABEL[zmode]; },
    zdelta: function () { return zmode === "tropical" ? null : (SID_DELTA[zmode] || 0); },
    ayanAt: ayanAt,
    tourPulse: function (key) { tourPulseKey = key; if (!key) draw(); },
    overlayForTest: function () { return chartOverlay; },   /* smoke: mid-glide overlay purity */
    window: { jd0: SKY.jd0, jd1: SKY.jd1 }
  };

  /* LAZY LOAD: the app boots on data/sky-core.js (a ~10y near-now slice, ~270KB)
     for a fast first paint; data/sky-loader.js fetches the full 1900-2100 grid in
     the background and calls this to swap it in with NO reload. We mutate the same
     body arrays + SKY bounds in place, so every live reader (skyAt/bodyAt/latAt,
     the slider, the off-map guard) upgrades at once. */
  window.SMUpgradeSky = function (full) {
    if (!full || !Array.isArray(full.bodies) || full.core) return false;   /* refuse another core */
    if (full.jd0 == null || full.jd1 == null) return false;
    /* generation gate (audit 2026-07-22): the booted core and the fetched full
       grid must be the SAME dataset export. A stale service-worker-cached
       sky.js from an older deploy must never pair with newer core data —
       the loader retries cache-busted on this rejection. */
    if (SKY.gen && full.gen !== SKY.gen) return false;
    var byKey = {};
    full.bodies.forEach(function (b) { byKey[b.key] = b; });
    if (!bodies.every(function (b) { return byKey[b.key] && byKey[b.key].lons; })) return false;
    bodies.forEach(function (b) { var f = byKey[b.key]; b.step = f.step; b.lons = f.lons; b.lats = f.lats; });
    SKY.jd0 = full.jd0; SKY.jd1 = full.jd1;
    if (window.SM && window.SM.window) { window.SM.window.jd0 = full.jd0; window.SM.window.jd1 = full.jd1; }
    draw(); syncTable(); syncDate();
    document.dispatchEvent(new Event("sm:skyfull"));
    return true;
  };
})();
