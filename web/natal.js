/* Star Math Mansplained — natal math. Any-date sidereal (Lahiri) positions +
   lagna (rising sign), computed on-device. Uses astronomy-engine (pure JS,
   ~arc-minute) for tropical positions, an exact pyswisseph Lahiri table
   (window.AYAN, yearly 1900–2100) for the ayanamsa, the Meeus mean-node
   polynomial for Rahu (Jyotisha uses the MEAN node), and the standard
   ascendant formula (see kb/lagna-ascendant.md). Verified against
   engine/natal.py (pyswisseph). */
(function () {
  "use strict";
  var A = window.Astronomy;

  /* ayanāṁśa lookup + normalize come from the shared core (single source) */
  var ayanamsa = window.SMCore.ayanAt, norm = window.SMCore.norm;

  /* interpolate a {jd0, step, lons} table, CLAMPED at both ends (edge value
     rather than dropping the reading past the last/first sample) */
  function interpTableLon(tbl, jd) {
    var i = (jd - tbl.jd0) / tbl.step, n = tbl.lons.length;
    if (i <= 0) return norm(tbl.lons[0]);
    if (i >= n - 1) return norm(tbl.lons[n - 1]);
    var k = Math.floor(i), f = i - k;
    return norm(tbl.lons[k] + window.SMCore.wrapDiff(tbl.lons[k + 1], tbl.lons[k]) * f);
  }

  /* tropical ecliptic-of-date longitude+latitude from an of-date equatorial */
  function eclOfDate(ra, dec, eps) {            /* ra hours, dec deg */
    var r = Math.PI / 180, a = ra * 15 * r, d = dec * r, e = eps * r;
    var lon = Math.atan2(Math.sin(a) * Math.cos(e) + Math.tan(d) * Math.sin(e), Math.cos(a));
    var lat = Math.asin(Math.sin(d) * Math.cos(e) - Math.cos(d) * Math.sin(e) * Math.sin(a));
    return { lon: norm(lon / r), lat: lat / r };
  }
  function obliquity(jd) {                       /* mean, deg */
    var T = (jd - 2451545.0) / 36525.0;
    return 23.4392911 - 0.0130042 * T - 1.64e-7 * T * T;
  }
  function nutObliq(jd) {   /* nutation in obliquity Δε (deg), Meeus leading terms —
                              gives TRUE obliquity to pair with apparent GAST */
    var T = (jd - 2451545.0) / 36525.0, r = Math.PI / 180;
    var Om = 125.04452 - 1934.136261 * T;        /* Moon's ascending node */
    var L = 280.4665 + 36000.7698 * T;           /* Sun mean longitude */
    var Lp = 218.3165 + 481267.8813 * T;         /* Moon mean longitude */
    return (9.20 * Math.cos(Om * r) + 0.57 * Math.cos(2 * L * r)
          + 0.10 * Math.cos(2 * Lp * r) - 0.09 * Math.cos(2 * Om * r)) / 3600;
  }
  function meanNode(jd) {                        /* Meeus; tropical deg */
    var T = (jd - 2451545.0) / 36525.0;
    return norm(125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000);
  }

  var PLANETS = [["sun", "Sun", "Ravi"], ["moon", "Moon", "Sandu"],
    ["mercury", "Mercury", "Budha"], ["venus", "Venus", "Sikura"],
    ["mars", "Mars", "Kuja"], ["jupiter", "Jupiter", "Guru"],
    ["saturn", "Saturn", "Senasuru"],
    ["uranus", "Uranus", "Uranus"], ["neptune", "Neptune", "Neptune"], ["pluto", "Pluto", "Pluto"]];
  var AB = { sun: "Sun", moon: "Moon", mercury: "Mercury", venus: "Venus",
    mars: "Mars", jupiter: "Jupiter", saturn: "Saturn",
    uranus: "Uranus", neptune: "Neptune", pluto: "Pluto" };

  /* birth: {utcMillis, lat, lon} → chart */
  window.computeChart = function (utcMillis, lat, lon) {
    var date = new A.AstroTime(new Date(utcMillis));
    var jd = utcMillis / 86400000 + 2440587.5;
    var ay = ayanamsa(jd), eps = obliquity(jd) + nutObliq(jd);   /* true obliquity */
    var bodies = [];
    PLANETS.forEach(function (p) {
      /* GEOCENTRIC of-date (Jyotisha standard — verified vs pyswisseph ≤0.4′) */
      var vec = A.GeoVector(A.Body[AB[p[0]]], date, true);
      var eqd = A.RotateVector(A.Rotation_EQJ_EQD(date), vec);
      var eq = A.EquatorFromVector(eqd);
      var ec = eclOfDate(eq.ra, eq.dec, eps);
      bodies.push({ key: p[0], en: p[1], si: p[2], lon: norm(ec.lon - ay) });
    });
    var rahu = norm(meanNode(jd) - ay);
    bodies.push({ key: "rahu", en: "Rahu", si: "Rahu", lon: rahu });
    bodies.push({ key: "ketu", en: "Ketu", si: "Ketu", lon: norm(rahu + 180) });
    /* Chiron from the shipped Swiss Ephemeris table (1900-2100, 10-day grid).
       CLAMPED at the edges: a birth in the last days of 2100 used to fall past
       the last sample and silently lose Chiron entirely; now it takes the edge
       value (a few days' drift ~0.1°, far better than omitting the body). */
    if (window.CHIRON) bodies.push({ key: "chiron", en: "Chiron", si: "the wounded healer", lon: interpTableLon(window.CHIRON, jd) });

    /* lagna: RAMC = GAST·15 + east lon; standard ascendant formula.
       Tropical MC first, then force each point into its correct hemisphere
       relative to the meridian before de-precessing to sidereal — the raw
       atan2 branch is 180° wrong for the ascendant past the polar circles and
       for the vertex at low latitude (both verified against swe.houses_ex). */
    var r = Math.PI / 180;
    var ramc = norm(A.SiderealTime(date) * 15 + lon) * r;
    var e = eps * r, phi = lat * r;
    var mcT = norm(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(e)) / r);
    var ascT = norm(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(e) + Math.tan(phi) * Math.sin(e))) / r);
    if (norm(ascT - mcT) >= 180) ascT = norm(ascT + 180);      /* ascendant is east of the meridian */
    var lagna = norm(ascT - ay);
    var mc = norm(mcT - ay);
    /* Vertex: the ascendant formula at co-latitude with RAMC+180, then forced
       into the western hemisphere (matches swe ascmc[3], both hemispheres) */
    var ramv = ramc + Math.PI, cophi = (90 - lat) * r;
    var vxT = norm(Math.atan2(Math.cos(ramv), -(Math.sin(ramv) * Math.cos(e) + Math.tan(cophi) * Math.sin(e))) / r);
    if (norm(vxT - mcT) < 180) vxT = norm(vxT + 180);          /* vertex is west of the meridian */
    var vertex = norm(vxT - ay);

    /* extra points (astro-seek parity):
       mean Lilith (lunar apogee, Meeus polynomial) + Part of Fortune */
    /* Black Moon Lilith = Swiss mean lunar apogee, from the shipped sidereal
       table (was a truncated polynomial ~4–6′ off Swiss) */
    if (window.APOGEE) bodies.push({ key: "lilith", en: "Lilith", si: "Black Moon", lon: interpTableLon(window.APOGEE, jd) });
    var sunEq = (function () {
      var vec = A.GeoVector(A.Body.Sun, date, true);
      return A.EquatorFromVector(A.RotateVector(A.Rotation_EQJ_EQD(date), vec));
    })();
    var sunAlt = A.Horizon(date, new A.Observer(lat, lon, 0), sunEq.ra, sunEq.dec, "normal").altitude;
    var moonL = bodies[1].lon, sunL = bodies[0].lon;
    var fortune = sunAlt > 0 ? norm(lagna + moonL - sunL)   /* day birth */
                             : norm(lagna + sunL - moonL);  /* night birth */
    bodies.push({ key: "fortune", en: "Fortune", si: "Pot of luck", lon: fortune, night: sunAlt <= 0 });

    return { jd: jd, ayanamsa: ay, lagna: lagna, mc: mc, vertex: vertex, bodies: bodies, dayBirth: sunAlt > 0 };
  };

  /* ---- shared Vedic interpretation tables (classical BPHS) ---- */
  window.VEDIC = {
    /* naisargika maitri: permanent friends/enemies (rest = neutral) */
    friends: {
      sun: ["moon", "mars", "jupiter"], moon: ["sun", "mercury"],
      mars: ["sun", "moon", "jupiter"], mercury: ["sun", "venus"],
      jupiter: ["sun", "moon", "mars"], venus: ["mercury", "saturn"],
      saturn: ["mercury", "venus"]
    },
    enemies: {
      sun: ["venus", "saturn"], moon: [],
      mars: ["mercury"], mercury: ["moon"],
      jupiter: ["mercury", "venus"], venus: ["sun", "moon"],
      saturn: ["sun", "moon", "mars"]
    },
    lords: ["mars", "venus", "mercury", "moon", "sun", "mercury",
      "venus", "mars", "jupiter", "saturn", "saturn", "jupiter"],
    exalt: { sun: 10, moon: 33, mars: 298, mercury: 165, jupiter: 95, venus: 357, saturn: 200 },
    relation: function (a, b) {
      if (a === b) return "same";
      if ((this.friends[a] || []).indexOf(b) >= 0) return "friend";
      if ((this.enemies[a] || []).indexOf(b) >= 0) return "enemy";
      return "neutral";
    },
    /* Jaimini chara karakas — 7-planet scheme, ranked by degree-in-sign
       (highest = Atmakaraka … lowest = Darakaraka). Zodiac-dependent! */
    KARAKAS: [["AK", "Atmakaraka", "the self / soul planet"],
      ["AmK", "Amatyakaraka", "career, the adviser"],
      ["BK", "Bhratrikaraka", "siblings, mentors"],
      ["MK", "Matrikaraka", "mother, home"],
      ["PK", "Putrakaraka", "children, students"],
      ["GK", "Gnatikaraka", "rivals, obstacles"],
      ["DK", "Darakaraka", "spouse / partner"]],
    charaKarakas: function (bodies) {           /* bodies: [{key, lon(display)}] */
      var seven = bodies.filter(function (b) {
        return ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"].indexOf(b.key) >= 0;
      }).slice();
      seven.sort(function (a, b) {                /* by degree-in-sign; key name breaks exact ties */
        var d = (b.lon % 30) - (a.lon % 30);
        return d !== 0 ? d : (a.key < b.key ? -1 : 1);
      });
      var out = {};
      seven.forEach(function (b, i) { out[b.key] = window.VEDIC.KARAKAS[i]; });
      return out;
    },
    dignity: function (key, lon) {              /* lon in the chosen zodiac */
      var sign = Math.floor(lon / 30), lord = this.lords[sign], own = (lord === key);
      if (this.exalt[key] != null) {
        if (Math.floor(this.exalt[key] / 30) === sign) return own ? "exalted (own sign)" : "exalted";
        if (Math.floor(((this.exalt[key] + 180) % 360) / 30) === sign) return "debilitated";
      }
      if (own) return "own sign";
      var rel = this.relation(key, lord);
      return rel === "friend" ? "friendly sign" : rel === "enemy" ? "enemy sign" : "neutral sign";
    }
  };
})();
