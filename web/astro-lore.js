/* Star Math — interpretive lore, shared. Pure functions, no DOM. The geometry
   (aspects) and the degree readings (navamsa, avastha, gandanta, the modern
   "degree theory") live here so the dial tap and the chart panels read the same.
   Longitudes: pass the DISPLAY (selected-frame) longitude for everything now —
   aspects, the modern degree layer, and the traditional layer (navamsa/avastha/
   gandanta). Expert 2026-07-08: one system throughout, no mixed methods. */
(function () {
  "use strict";

  /* the five major aspects: angle, glyph, plain name, what the angle does */
  var ASPECTS = [
    [0,   "☌", "conjunction", "Same spot on the dial. The two blend into one loud signal, for better or worse."],
    [60,  "⚹", "sextile",     "A friendly 60°. A quiet opening, useful if you reach for it, easy to miss if you don't."],
    [90,  "□", "square",      "A hard 90°. Friction that forces the issue into the open."],
    [120, "△", "trine",       "An easy 120°. Things click with little effort."],
    [180, "☍", "opposition",  "Dead opposite across the sky. A see-saw, push and pull, usually felt through other people."]
  ];
  var DEFAULT_ORB = 3;

  /* one-line theme per body, neutral enough to read in any context */
  var THEME = {
    sun: "core self and vitality", moon: "moods and instinct",
    mercury: "thinking and talk", venus: "love, money and taste",
    mars: "drive and temper", jupiter: "growth and luck",
    saturn: "discipline and limits", uranus: "shocks and the need to break free",
    neptune: "dreams and blur", pluto: "power and obsession",
    rahu: "hunger and ambition", ketu: "release and the past",
    chiron: "the old wound that teaches",
    ac: "how you come across", dc: "close relationships",
    mc: "career and reputation", ic: "home and roots",
    vertex: "fated meetings", lilith: "the unfiltered side",
    fortune: "where things come easy"
  };
  function theme(key) { return THEME[key] || "its own business"; }

  /* verb that makes the two-sided read grammatical: "{theme} {verb} {theme}" */
  var MUTUAL_VERB = { 0: "fuses with", 60: "opens a door to", 90: "grinds against", 120: "flows easily with", 180: "pulls against" };

  function norm180(d) { d = Math.abs(d) % 360; return d > 180 ? 360 - d : d; }

  /* tightest major aspect between two display longitudes, or null */
  function detect(a, b, orb) {
    orb = orb == null ? DEFAULT_ORB : orb;
    var d = norm180(a - b), best = null;
    for (var i = 0; i < ASPECTS.length; i++) {
      var o = Math.abs(d - ASPECTS[i][0]);
      if (o <= orb && (!best || o < best.orb)) best = { asp: ASPECTS[i], orb: o };
    }
    return best;
  }

  /* every major aspect a focus point makes to a pool of points, tightest first.
     focus/pts carry {key, en, lon} where lon is a DISPLAY longitude. Rahu-Ketu's
     built-in 180 is suppressed (it's definitional, not a real contact). skipKey
     defaults to the focus's own key (for a same-set pool); pass null for a
     cross-set pool so a same-key contact still counts (e.g. a Saturn return:
     transiting Saturn on natal Saturn). */
  function aspectsFrom(focus, pts, orb, skipKey) {
    var sk = skipKey === undefined ? focus.key : skipKey;
    var out = [];
    pts.forEach(function (p) {
      if (sk != null && p.key === sk) return;
      if ((focus.key === "rahu" && p.key === "ketu") || (focus.key === "ketu" && p.key === "rahu")) return;
      var hit = detect(focus.lon, p.lon, orb);
      if (hit) out.push({ o: p, asp: hit.asp, orb: hit.orb });
    });
    out.sort(function (x, y) { return x.orb - y.orb; });
    return out;
  }

  /* the two-sided read: what the contact means FROM each planet's side */
  function mutualLines(aspAngle, aKey, aEn, bKey, bEn) {
    var v = MUTUAL_VERB[aspAngle] || "meets";
    return [
      "For <b>" + aEn + "</b>, " + theme(aKey) + " " + v + " " + bEn + "'s " + theme(bKey) + ".",
      "For <b>" + bEn + "</b>, " + theme(bKey) + " " + v + " " + aEn + "'s " + theme(aKey) + "."
    ];
  }

  /* ---------- degree readings ---------- */

  /* Navamsa (D9): continuous ninth-harmonic division from 0 Aries. Sidereal. */
  function navamsaIndex(dispLon) { return Math.floor(((dispLon % 360) + 360) % 360 / (30 / 9)) % 12; }

  /* Baladi avastha: a planet's "age", hence strength, by its degree in the sign.
     Odd signs run infant->dead; even signs run the reverse. Sidereal. */
  var AVASTHA = [
    { name: "infant", note: "its strength barely awake" },
    { name: "child", note: "still gathering strength" },
    { name: "adult", note: "at full strength, the strongest of the five" },
    { name: "old", note: "its strength fading" },
    { name: "dead", note: "the weakest state, little force to give" }
  ];
  function avastha(dispLon) {
    dispLon = ((dispLon % 360) + 360) % 360;
    var signIx = Math.floor(dispLon / 30), band = Math.floor((dispLon % 30) / 6);
    var oddSign = signIx % 2 === 0;               /* 0-based even index = odd sign (Aries, Gemini...) */
    return AVASTHA[oddSign ? band : 4 - band];
  }

  /* Gandanta: the water-to-fire "knot" the tradition treats as a karmic snag,
     the last 3deg20' of a water sign or first 3deg20' of a fire sign. Sidereal. */
  function gandanta(dispLon) {
    dispLon = ((dispLon % 360) + 360) % 360;
    var signIx = Math.floor(dispLon / 30), deg = dispLon % 30;
    var water = signIx === 3 || signIx === 7 || signIx === 11;  /* Cancer, Scorpio, Pisces */
    var fire = signIx === 0 || signIx === 4 || signIx === 8;    /* Aries, Leo, Sagittarius */
    return (water && deg >= 26.6667) || (fire && deg <= 3.3333);
  }

  /* the modern, viral "degree theory": the degree NUMBER borrows a sign's flavour
     (0deg = Aries, 1deg = Taurus ... cycling every 12). Runs on the DISPLAY degree,
     since it's a modern layer that goes with whatever sign we're showing. */
  var DEG_VIBE = ["raw and go-first", "steady and sensual", "restless and chatty",
    "tender and guarded", "bold and showy", "precise and fixing", "balancing and relational",
    "intense and all-or-nothing", "roaming and big-picture", "driven and cool",
    "offbeat and detached", "dreamy and porous"];
  function degreeTheory(dispLon) {
    var deg = Math.floor(((dispLon % 30) + 30) % 30);
    var ix = deg % 12;
    return { deg: deg, signIx: ix, vibe: DEG_VIBE[ix] };
  }
  function anaretic(dispLon) { return Math.floor(((dispLon % 30) + 30) % 30) === 29; }
  function freshDegree(dispLon) { return Math.floor(((dispLon % 30) + 30) % 30) === 0; }

  window.SMLore = {
    ASPECTS: ASPECTS, DEFAULT_ORB: DEFAULT_ORB,
    theme: theme, detect: detect, aspectsFrom: aspectsFrom, mutualLines: mutualLines,
    navamsaIndex: navamsaIndex, avastha: avastha, gandanta: gandanta,
    degreeTheory: degreeTheory, anaretic: anaretic, freshDegree: freshDegree
  };
})();
