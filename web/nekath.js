/* Nekath — the timing engine (sprint T1+). This file is PURE MATH: no DOM, no
   storage, no network. It grows in ticket order (T1 sunrise/sunset, T2 the
   daily windows + horas, T3 day scoring); each layer is gated in
   engine/validate.py and/or the browser smoke before the next lands.

   FRAME NOTE: nothing in THIS file touches the zodiac at all — rise/set is
   pure geometry of Sun vs horizon. The litha frame rule (always sidereal,
   domain expert 2026-08-06) bites in T2/T3 where nakshatra/tithi enter; see
   panchanga.js and docs/SPRINT-NEKATH.md OQ1.

   sunTimes(jd, lat, lon): solar noon, sunrise and sunset for the solar day
   nearest jd, as UT julian dates. lon EAST-positive degrees (the app's
   PLACE_LIST convention). Standard almanac horizon: the Sun's upper limb at
   -0.833° altitude (refraction + semidiameter), which is what printed rise/set
   times — and the rahu-kalaya grid built on them (T2) — use. Polar edge days
   return null rise/set (midnight sun / polar night) with noon still real;
   callers must degrade, never NaN.

   Method: NOAA mean solar elements give the Sun's position; the rise and set
   instants are then found by BISECTING the Sun's actual altitude across the
   horizon crossing (42 halvings ≈ sub-second) rather than trusting the plain
   hour-angle formula, whose small-angle shortcuts drift past 2 minutes at
   London latitudes near the equinoxes. Validated in engine/validate.py
   against pyswisseph swe.rise_trans (Moshier) for Colombo/London/Singapore/
   Perth across solstices, an equinox and a DST boundary, tolerance 2 min. */
(function () {
  "use strict";
  var RAD = Math.PI / 180;
  var J2000 = 2451545.0;
  var EPS = 23.4397 * RAD;   /* mean obliquity */
  var H0 = -0.833;           /* standard rise/set altitude: refraction + upper limb */

  /* mean solar quantities at jd (UT is fine at this accuracy) */
  function solar(jd) {
    var d = jd - J2000;
    var M = ((357.5291 + 0.98560028 * d) % 360 + 360) % 360;          /* mean anomaly */
    var C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) +
      0.0003 * Math.sin(3 * M * RAD);                                  /* equation of centre */
    /* apparent ecliptic longitude OF DATE. The textbook sunrise-equation form
       (M + C + 282.9372) pins the perihelion argument at J2000 — the missing
       perihelion+precession drift (0.0000471°/day) had accumulated to ~0.46°
       by 2026 ≈ 2 minutes of rise/set. +drift, −0.0057° aberration; residual
       nutation ±0.005° ≈ ±1s, ignored. Caught by the validate.py Swiss gates. */
    var L = (M + C + 282.9372 + 0.0000471 * d - 0.0057) % 360;
    var dec = Math.asin(Math.sin(L * RAD) * Math.sin(EPS));            /* declination, rad */
    var ra = Math.atan2(Math.sin(L * RAD) * Math.cos(EPS), Math.cos(L * RAD)) / RAD;
    return { M: M, L: L, dec: dec, ra: ((ra % 360) + 360) % 360 };
  }

  /* the Sun's altitude (deg) at jd from lat/lon — RA/dec vs sidereal time */
  function altitude(jd, lat, lon) {
    var s = solar(jd);
    var gmst = (280.46061837 + 360.98564736629 * (jd - J2000)) % 360;
    var H = (((gmst + lon - s.ra) % 360) + 360) % 360;
    return Math.asin(Math.sin(lat * RAD) * Math.sin(s.dec) +
      Math.cos(lat * RAD) * Math.cos(s.dec) * Math.cos(H * RAD)) / RAD;
  }

  /* bisect the horizon crossing inside [lo, hi]. rising: below→above. */
  function crossing(lo, hi, lat, lon, rising) {
    for (var i = 0; i < 42; i++) {
      var mid = (lo + hi) / 2;
      var above = altitude(mid, lat, lon) > H0;
      if (above === rising) hi = mid; else lo = mid;
    }
    return (lo + hi) / 2;
  }

  function sunTimes(jd, lat, lon) {
    /* nearest mean solar noon to jd for this longitude */
    var n = Math.round(jd - J2000 - 0.0009 + lon / 360);
    var Jstar = J2000 + 0.0009 - lon / 360 + n;
    var s = solar(Jstar);
    var noon = Jstar + 0.0053 * Math.sin(s.M * RAD) - 0.0069 * Math.sin(2 * s.L * RAD);
    /* polar guard: does the Sun cross H0 at all this day? (midnight sun /
       polar night → null rise/set, never NaN; noon stays real) */
    var cosH = (Math.sin(H0 * RAD) - Math.sin(lat * RAD) * Math.sin(s.dec)) /
      (Math.cos(lat * RAD) * Math.cos(s.dec));
    if (cosH < -1 || cosH > 1) return { noon: noon, rise: null, set: null };
    return {
      noon: noon,
      rise: crossing(noon - 0.5, noon, lat, lon, true),
      set: crossing(noon, noon + 0.5, lat, lon, false)
    };
  }

  /* ---- T2: the daily windows + planetary hours ----
     All rules lifted verbatim from kb/seed/nekath-muhurta.md §9 (sourced);
     nothing invented here. Every function below is LOCATION-LOCAL: jd is any
     UT instant inside the target LOCAL day, tzMin is that place's UTC offset
     in minutes AT that date (the caller resolves zones via people.js
     tzOffsetMin, which reads the browser's IANA database — never hand-roll
     DST here). Weekday comes from the TARGET location's calendar, not the
     device's. */

  /* local weekday (0=Sun..6=Sat) and the local day's noon as a UT jd */
  function localDay(jd, tzMin) {
    var localJD = jd + tzMin / 1440;
    var dayStart = Math.floor(localJD + 0.5) - 0.5;            /* local midnight, local-jd */
    return {
      weekday: ((Math.floor(localJD + 0.5) + 1) % 7 + 7) % 7,  /* 2440588 = Thu 1970-01-01 */
      noonUT: dayStart + 0.5 - tzMin / 1440                    /* local noon as UT jd */
    };
  }
  /* "09:07" local clock string for a UT jd */
  function fmtLocal(jd, tzMin) {
    var d = new Date((jd - 2440587.5) * 86400000 + tzMin * 60000);
    return String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
  }

  /* §9.1/§9.2 segment tables: which of the 8 sunrise→sunset segments each
     malefic window occupies, by weekday 0=Sun..6=Sat. Straight from the seed
     note (rahu-kalaya.lk / gotirupati cross-check). */
  var SEG = {
    rahu:      [8, 2, 7, 5, 6, 4, 3],
    yamaganda: [5, 4, 3, 2, 1, 7, 6],
    gulika:    [7, 6, 5, 4, 3, 2, 1]
  };
  var WIN_NAME = {
    rahu: { en: "Rahu Kalaya", si: "රාහු කාලය" },
    yamaganda: { en: "Yamaganda", si: "යමගණ්ඩ" },
    gulika: { en: "Gulika Kalaya", si: "ගුලික" }
  };
  /* the tradition holds Rahu on Tue/Fri/Sun to be more malefic (seed §9.1) */
  var RAHU_STRONG_DAYS = [0, 2, 5];

  function badWindows(jd, lat, lon, tzMin) {
    var day = localDay(jd, tzMin);
    var t = sunTimes(day.noonUT, lat, lon);
    if (t.rise == null || t.set == null) {
      return { weekday: day.weekday, sunrise: null, sunset: null, polar: true, windows: [] };
    }
    var segLen = (t.set - t.rise) / 8, out = [];
    Object.keys(SEG).forEach(function (k) {
      var seg = SEG[k][day.weekday];                 /* 1..8 */
      var s = t.rise + (seg - 1) * segLen, e = s + segLen;
      out.push({
        key: k, en: WIN_NAME[k].en, si: WIN_NAME[k].si, segment: seg,
        start: s, end: e,
        startLocal: fmtLocal(s, tzMin), endLocal: fmtLocal(e, tzMin),
        strong: k === "rahu" && RAHU_STRONG_DAYS.indexOf(day.weekday) >= 0
      });
    });
    out.sort(function (a, b) { return a.start - b.start; });
    return { weekday: day.weekday, sunrise: t.rise, sunset: t.set, polar: false, windows: out };
  }

  /* §9.3 horas: 24 planetary hours — 12 across the day (sunrise→sunset), 12
     across the night (sunset→NEXT sunrise), so they stretch and shrink with
     the season. First hora starts at sunrise, ruled by the weekday's lord;
     then the fixed cycle Sun→Venus→Mercury→Moon→Saturn→Jupiter→Mars repeats
     (24 later = +3 in the cycle = the NEXT day's lord, which is exactly why
     the weekday lords are what they are). Subha: Mercury/Jupiter/Venus and a
     WAXING Moon; asubha: Sun/Mars/Saturn and a waning Moon — the Moon's tag
     needs the paksha, so callers pass waxingMoon from PANCHANGA's tithi. */
  var HORA_SEQ = ["sun", "venus", "mercury", "moon", "saturn", "jupiter", "mars"];
  var DAY_LORD = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn"];
  var HORA_EN = { sun: "Sun", moon: "Moon", mars: "Mars", mercury: "Mercury",
    jupiter: "Jupiter", venus: "Venus", saturn: "Saturn" };
  function horas(jd, lat, lon, tzMin, waxingMoon) {
    var day = localDay(jd, tzMin);
    var t = sunTimes(day.noonUT, lat, lon);
    var t2 = sunTimes(day.noonUT + 1, lat, lon);
    if (t.rise == null || t.set == null || t2.rise == null) return [];   /* polar: degrade */
    var dayLen = (t.set - t.rise) / 12, nightLen = (t2.rise - t.set) / 12;
    var startIx = HORA_SEQ.indexOf(DAY_LORD[day.weekday]);
    var out = [];
    for (var i = 0; i < 24; i++) {
      var isDay = i < 12;
      var s = isDay ? t.rise + i * dayLen : t.set + (i - 12) * nightLen;
      var e = isDay ? s + dayLen : s + nightLen;
      var ruler = HORA_SEQ[(startIx + i) % 7];
      var subha = ruler === "mercury" || ruler === "jupiter" || ruler === "venus" ||
        (ruler === "moon" && !!waxingMoon);
      out.push({ ruler: ruler, en: HORA_EN[ruler], day: isDay, subha: subha,
        start: s, end: e, startLocal: fmtLocal(s, tzMin), endLocal: fmtLocal(e, tzMin) });
    }
    return out;
  }

  /* ---- T3: day scoring per activity ----
     scoreDay answers "is this day alright for X" as a LEAN WITH REASONS —
     decision D1: a suggestion, never a verdict, never a bare number in the UI.
     Every rule is sourced: categories + event mapping from
     kb/seed/nekath-muhurta.md §8.1/§8.2 (T3a, drikpanchang cross-checked),
     rikta tithis + Vishti from §7, the nine avoided yogas from
     kb/seed/panchanga.md §4 (Nityayoga/mPanchang). LITHA RULE: the Moon's
     nakshatra, tithi and yoga here are ALWAYS sidereal (domain expert 2026-08-06) —
     raw .lon, never display .dlon. The day is anchored at LOCAL SUNRISE, the
     instant a printed litha describes; polar days fall back to local noon. */

  /* §8.1 category per sidereal nakshatra index 0=Ashwini..26=Revati */
  var NAK_CAT = ["kshipra", "ugra", "mishra", "sthira", "mridu", "tikshna",
    "chara", "kshipra", "tikshna", "ugra", "ugra", "sthira", "kshipra",
    "mridu", "chara", "mishra", "mridu", "tikshna", "tikshna", "ugra",
    "sthira", "chara", "chara", "chara", "ugra", "sthira", "mridu"];
  var CAT_WORD = { sthira: "a fixed (sthira) star, for things meant to last",
    chara: "a movable (chara) star, the travel kind",
    ugra: "a fierce (ugra) star the tradition keeps away from gentle starts",
    mridu: "a soft (mridu) star, the marriage-and-music kind",
    kshipra: "a swift (kshipra) star, good for quick launches",
    tikshna: "a sharp (tikshna) star, kept for endings and harsh work",
    mishra: "a mixed (mishra) star, middling for most starts" };
  /* §8.2 event table (T3a). cats/tithis empty = honest gap: scored
     generic-auspicious and the UI says so rather than inventing a category. */
  var ACTIVITIES = {
    generic:   { en: "Something important", cats: [], tithis: [] },
    marriage:  { en: "Marriage", cats: ["mridu", "sthira"], tithis: ["bhadra", "purna"] },
    building:  { en: "Building / foundation", cats: ["sthira"], tithis: ["jaya"] },
    entry:     { en: "Housewarming / moving in", cats: ["sthira"], tithis: ["jaya"] },
    business:  { en: "Opening a business", cats: ["kshipra"], tithis: ["jaya"] },
    contract:  { en: "Signing a contract", cats: ["kshipra", "mridu"], tithis: ["jaya"] },
    letters:   { en: "First letters / starting study", cats: ["kshipra"], tithis: ["bhadra"] },
    travel:    { en: "Travel / departure", cats: ["chara"], tithis: ["bhadra", "jaya"] },
    naming:    { en: "Naming a child", cats: [], tithis: [] },
    firstfood: { en: "First solid food", cats: [], tithis: [] }
  };
  var TITHI_CLASS = ["nanda", "bhadra", "jaya", "rikta", "purna"];   /* (num-1)%5, ×3 per paksha */
  /* the nine yogas classically avoided (panchanga.md §4, sourced) */
  var BAD_YOGA = ["Vishkambha", "Atiganda", "Shula", "Ganda", "Vyaghata",
    "Vajra", "Vyatipata", "Parigha", "Vaidhriti"];
  var SUBHA_LORD = { Mercury: 1, Jupiter: 1, Venus: 1, Moon: 0, Sun: -1, Mars: -1, Saturn: -1 };
  /* transit voice — mirrors people.js ASPECT_QUALITY so the app speaks with
     one mouth; benefic flows lift a day, malefic pressure weighs it */
  var T_VERB = { 0: "is sitting right on", 60: "is at an easy angle to",
    90: "is pushing hard against", 120: "is flowing smoothly to", 180: "sits squarely opposite" };
  var T_BENEFIC = { jupiter: 1, venus: 1 }, T_MALEFIC = { saturn: 1, mars: 1, rahu: 1, ketu: 1 };

  /* transits: optional array in people.js transitAspects shape
     ({t:{key,en}, n:{key,en}, asp:[angle,...], orb}) — the caller computes them
     against the person's chart FOR THIS jd and passes them in; this module
     never reaches into chart internals. */
  function scoreDay(jd, lat, lon, tzMin, activityKey, transits) {
    var act = ACTIVITIES[activityKey] || ACTIVITIES.generic;
    var day = localDay(jd, tzMin);
    var t = sunTimes(day.noonUT, lat, lon);
    var anchor = t.rise != null ? t.rise : day.noonUT;   /* the litha's instant */
    var SMx = (typeof window !== "undefined" ? window : globalThis).SM;
    var PAN = (typeof window !== "undefined" ? window : globalThis).PANCHANGA;
    var sun = SMx.bodyAt("sun", anchor), moon = SMx.bodyAt("moon", anchor);
    var pa = PAN.compute(anchor, sun.lon, moon.lon);     /* RAW sidereal — litha rule */
    var nakIx = Math.floor((((moon.lon % 360) + 360) % 360) / (360 / 27));
    var cat = NAK_CAT[nakIx];
    var tclass = TITHI_CLASS[(pa.tithi.num - 1) % 5];
    var score = 0, reasons = [];
    function say(dir, text) { score += dir; reasons.push({ dir: dir > 0 ? 1 : dir < 0 ? -1 : 0, text: text }); }

    /* 1. the Moon's star vs the activity's categories (§8.1/§8.2) */
    var nakName = SMx.nakOf ? SMx.nakOf(moon.lon).replace(/ p\d/, "") : ("star " + (nakIx + 1));
    if (act.cats.indexOf(cat) >= 0) {
      say(+2, "The Moon spends the day in " + nakName + ", " + CAT_WORD[cat] +
        ". Exactly the kind the tradition picks for this.");
    } else if (cat === "ugra" || cat === "tikshna") {
      say(-2, "The Moon sits in " + nakName + ", " + CAT_WORD[cat] + ".");
    } else if (act.cats.length) {
      say(0, "The Moon's star that day is " + nakName + ", " + CAT_WORD[cat] +
        ". Not the favoured kind for this, not against it either.");
    } else {
      say(0, "The Moon's star is " + nakName + ", " + CAT_WORD[cat] +
        ". The old lists don't name a favoured star-type for this one, so the day rests on the rest of the litha.");
    }
    /* 2. tithi: class match, rikta against (§7/§8.2) */
    if (tclass === "rikta") {
      say(-2, "It's a rikta tithi (lunar day " + pa.tithi.num +
        "), one of the empty-handed ones the tradition avoids for new starts.");
    } else if (act.tithis.indexOf(tclass) >= 0) {
      say(+1, "The lunar day is a " + tclass + " tithi, the class the old lists actually name for this kind of thing.");
    }
    /* 3. vara: the weekday's lord, a mild weight (§7, same split as the horas) */
    var lordW = SUBHA_LORD[pa.vara.lord] || 0;
    if (lordW > 0) say(+0.5, pa.vara.en + " belongs to " + pa.vara.lord + ", one of the gentle lords. A mild plus.");
    if (lordW < 0) say(-0.5, pa.vara.en + " belongs to " + pa.vara.lord + ", one of the heavy lords. A mild drag, nothing fatal.");
    /* 4. karana: Vishti avoided for beginnings (§5 panchanga / §7) */
    if (pa.vishti) say(-1.5, "Vishti (Bhadra) karana covers part of the day, the half-tithi the litha singles out to avoid for beginnings.");
    /* 5. yoga: the nine classically avoided (panchanga.md §4) */
    if (BAD_YOGA.indexOf(pa.yoga) >= 0) {
      say(-1.5, "The day's yoga is " + pa.yoga + ", one of the nine the almanac flags. A caution, not a wall.");
    }
    /* 6. the sky vs THEIR chart (caller-supplied transits, capped ±2) */
    var tPlus = 0, tMinus = 0;
    (transits || []).forEach(function (x) {
      var a = x.asp[0], verb = T_VERB[a] || "touches";
      if (T_MALEFIC[x.t.key] && (a === 0 || a === 90 || a === 180) && tMinus > -2) {
        tMinus -= 1;
        say(-1, x.t.en + " in the sky " + verb + " their " + x.n.en + " that day. Pressure, the kind that slows a start.");
      } else if (T_BENEFIC[x.t.key] && (a === 0 || a === 60 || a === 120) && tPlus < 2) {
        tPlus += 1;
        say(+1, x.t.en + " " + verb + " their " + x.n.en + " that day. The easy kind of contact, wind at the back.");
      }
    });

    var lean = score >= 2 ? "favoured" : score <= -2 ? "avoided" : "mixed";
    return {
      lean: lean,
      reasons: reasons,
      windows: badWindows(jd, lat, lon, tzMin).windows,
      detail: { score: score, activity: act.en, nak: nakName, cat: cat,
        tithi: pa.tithi, tclass: tclass, yoga: pa.yoga, karana: pa.karana,
        vara: pa.vara.en, vishti: pa.vishti, sunrise: t.rise, sunset: t.set,
        anchor: anchor }
    };
  }

  var API = { sunTimes: sunTimes, badWindows: badWindows, horas: horas,
    localDay: localDay, fmtLocal: fmtLocal,
    scoreDay: scoreDay, ACTIVITIES: ACTIVITIES, NAK_CAT: NAK_CAT };
  /* window in the app; globalThis so engine/validate.py can gate this exact
     file from node (no browser) — same single source, no port to drift */
  (typeof window !== "undefined" ? window : globalThis).NEKATH = API;
})();
