/* Panchanga — the five limbs of the traditional daily almanac (the "litha" a
   Sri Lankan reader checks each morning), all pure math from the Sun and Moon:
     tithi   lunar day    = Moon-Sun elongation / 12°   (30 per lunar month)
     vara    weekday      = the day of the week
     nakshatra            = the Moon's star (callers print it; not computed here)
     yoga    Sun+Moon sum / (360/27)  (27 yogas)
     karana  half-tithi   = elongation / 6°   (60 per month, 11 names)

   FRAME (domain expert, 2026-08-06): the litha is ALWAYS SIDEREAL, regardless of
   the zodiac system the user has the dial set to — the almanac is a published
   artifact, not the person's chart, so this is two frames on purpose, not
   mixed methods. Callers pass RAW sidereal-Lahiri longitudes (the shipped
   data's native frame), never display longitudes. Per limb: tithi and karana
   are Moon−Sun DIFFERENCES so the ayanamsa cancels either way; vara is just
   the weekday; but yoga is the Sun+Moon SUM, which shifts by TWICE the
   ayanamsa in a non-sidereal frame (~48° on tropical ≈ 3.6 yogas wrong), and
   the nakshatra leg shifts by the full ayanamsa (~1.8 stars) — which is why
   the frame choice here is load-bearing, and why the earlier header's claim
   that yoga was frame-invariant was simply wrong (a sum is not a difference).
   This deliberately REVERSES the 2026-07-08 selected-frame pin: that ruling
   was about mixing ayanamsas inside ONE chart; the chart layer still follows
   the selection everywhere else. Do not "re-fix" either direction.
   window.PANCHANGA */
(function () {
  "use strict";
  function norm(x) { return ((x % 360) + 360) % 360; }

  var TITHI = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi",
    "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"];
  var YOGA = ["Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda",
    "Sukarma", "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva", "Vyaghata", "Harshana",
    "Vajra", "Siddhi", "Vyatipata", "Variyana", "Parigha", "Shiva", "Siddha", "Sadhya",
    "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti"];
  var KARANA_MOV = ["Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti"];
  /* Vishti (a.k.a. Bhadra) is the one the tradition treats as inauspicious */
  var VARA = [
    { en: "Sunday", si: "Ravi", lord: "Sun" }, { en: "Monday", si: "Sandu", lord: "Moon" },
    { en: "Tuesday", si: "Angaharuwada (Kuja)", lord: "Mars" }, { en: "Wednesday", si: "Badada (Budha)", lord: "Mercury" },
    { en: "Thursday", si: "Brahaspatinda (Guru)", lord: "Jupiter" }, { en: "Friday", si: "Sikurada (Sikura)", lord: "Venus" },
    { en: "Saturday", si: "Senasurada (Senasuru)", lord: "Saturn" }
  ];

  /* sunLon / moonLon: RAW SIDEREAL-LAHIRI longitudes (deg) — the litha's frame,
     always (domain expert 2026-08-06). Callers pass .lon, never display .dlon. jd: weekday. */
  function compute(jd, sunLon, moonLon) {
    var elong = norm(moonLon - sunLon);

    var ti = Math.floor(elong / 12);                         /* 0..29 */
    var tithi = {
      num: ti + 1,
      paksha: ti < 15 ? "Shukla" : "Krishna",                /* waxing / waning */
      name: ti === 14 ? "Purnima" : ti === 29 ? "Amavasya" : TITHI[ti % 15],
      pct: ((elong % 12) / 12 * 100)                         /* how far through this tithi */
    };

    var yoga = YOGA[Math.floor(norm(sunLon + moonLon) / (360 / 27))];

    var h = Math.floor(elong / 6) + 1;                       /* half-tithi 1..60 */
    var karana = h === 1 ? "Kimstughna"
      : h <= 57 ? KARANA_MOV[(h - 2) % 7]
      : ["Shakuni", "Chatushpada", "Naga"][h - 58];

    var wd = new Date((jd - 2440587.5) * 86400000).getDay();  /* local weekday, 0=Sun */

    return { tithi: tithi, yoga: yoga, karana: karana, vara: VARA[wd],
      vishti: karana === "Vishti" };
  }

  window.PANCHANGA = { compute: compute, TITHI: TITHI, YOGA: YOGA, VARA: VARA };
})();
