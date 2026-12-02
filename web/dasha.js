/* Vimshottari Dasha — the tradition's predictive backbone, pure deterministic
   math from the Moon's birth nakshatra IN THE CHART'S SELECTED FRAME
   (whole-chart consistency, expert 2026-07-08 — not hard-pinned sidereal). The 120-year cycle runs
   through the 9 planets in a fixed order with fixed lengths; the starting lord
   is the ruler of the birth nakshatra, and the balance of that first period is
   the fraction of the nakshatra the Moon has yet to cross. Nested sub-periods
   (antardasha) run the same 9 planets in the same order, each scaled to its
   parent. All checkable against any almanac. window.DASHA. */
(function () {
  "use strict";

  /* fixed Vimshottari order + years (sum = 120) */
  var SEQ = [
    ["ketu", "Ketu", 7], ["venus", "Venus", 20], ["sun", "Sun", 6],
    ["moon", "Moon", 10], ["mars", "Mars", 7], ["rahu", "Rahu", 18],
    ["jupiter", "Jupiter", 16], ["saturn", "Saturn", 19], ["mercury", "Mercury", 17]
  ];
  var TOTAL = 120;
  var YEAR_DAYS = 365.2425;                       /* Vimshottari uses the solar year */
  var NAK_SPAN = 360 / 27;                         /* 13°20' */

  /* nakshatra index (0-26) -> starting dasha lord: the lords cycle Ketu..Mercury
     every 3 nakshatras (Ashwini=Ketu, Bharani=Venus, Krittika=Sun, ...) */
  function lordOfNak(nakIx) { return SEQ[nakIx % 9]; }

  function seqFrom(startKey) {
    var i = 0;
    for (; i < SEQ.length; i++) if (SEQ[i][0] === startKey) break;
    var out = [];
    for (var k = 0; k < SEQ.length; k++) out.push(SEQ[(i + k) % SEQ.length]);
    return out;
  }

  /* full mahadasha timeline from a birth Moon longitude (deg, SELECTED frame —
     the caller passes display-frame values, do not re-pin to Lahiri) and the
     birth JD. The first period is the BALANCE of the running lord at birth, then
     the cycle continues, wrapping, until it covers a full 120 years from birth
     (so any age is inside the returned span). */
  function timeline(moonLon, birthJD) {
    moonLon = ((moonLon % 360) + 360) % 360;
    var nakIx = Math.floor(moonLon / NAK_SPAN);
    var into = (moonLon - nakIx * NAK_SPAN) / NAK_SPAN;   /* fraction crossed */
    var order = seqFrom(lordOfNak(nakIx)[0]);
    var out = [], jd = birthJD;
    /* first entry = remaining portion of the birth-nakshatra lord's period */
    var yrs0 = order[0][2] * (1 - into);
    out.push({ key: order[0][0], en: order[0][1], startJD: jd, endJD: jd + yrs0 * YEAR_DAYS, years: yrs0 });
    jd = out[0].endJD;
    var i = 1;
    while (jd - birthJD < TOTAL * YEAR_DAYS) {               /* wrap the cycle to 120yr */
      var L = order[i % order.length];
      out.push({ key: L[0], en: L[1], startJD: jd, endJD: jd + L[2] * YEAR_DAYS, years: L[2] });
      jd = out[out.length - 1].endJD;
      i++;
    }
    return out;
  }

  /* antardasha (sub-periods) within one mahadasha: the same 9 lords in order,
     each lasting parentYears * lordYears / 120, starting from the maha lord */
  function subPeriods(maha) {
    var order = seqFrom(maha.key), out = [], jd = maha.startJD;
    for (var i = 0; i < order.length; i++) {
      var yrs = maha.years * order[i][2] / TOTAL;
      var end = jd + yrs * YEAR_DAYS;
      out.push({ key: order[i][0], en: order[i][1], startJD: jd, endJD: end, years: yrs });
      jd = end;
    }
    return out;
  }

  /* the running maha + antar at a given JD (default: now-ish via caller) */
  function at(moonLon, birthJD, jd) {
    var line = timeline(moonLon, birthJD);
    var maha = null;
    for (var i = 0; i < line.length; i++) if (jd >= line[i].startJD && jd < line[i].endJD) { maha = line[i]; break; }
    if (!maha) return null;                          /* before birth or past 120yr */
    var subs = subPeriods(maha), antar = null;
    for (var j = 0; j < subs.length; j++) if (jd >= subs[j].startJD && jd < subs[j].endJD) { antar = subs[j]; break; }
    return { maha: maha, antar: antar, subs: subs, timeline: line };
  }

  window.DASHA = { timeline: timeline, subPeriods: subPeriods, at: at, SEQ: SEQ, lordOfNak: lordOfNak };
})();
