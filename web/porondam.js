/* Porondam — Sri Lankan marriage compatibility (dasa porondam, the 10-agreement
   standard). Pure math from each person's birth nakshatra + Moon rasi (sidereal
   Lahiri, the tradition's frame). Rules + tables are from the project KB note
   kb/seed/porondam.md (sourced: Kendra.lk, Prokerala, FindYourFate). Bride =
   the female chart, groom = the male; several porondam are directional so the
   caller passes (bride, groom). window.PORONDAM.

   Nakshatra index 0-26 follows the app's NAK order (Ashwini..Revati). Moon rasi
   0-11 (Aries..Pisces). This engine reports pass/fail per porondam + the grade;
   it does not assign gender-typed severity beyond what the rules encode. */
(function () {
  "use strict";
  var N = 27;
  function grp(map) { var g = {}; Object.keys(map).forEach(function (k) { map[k].forEach(function (i) { g[i] = k; }); }); return g; }

  /* gana class per nakshatra */
  var GANA = grp({
    Deva: [0, 4, 6, 7, 12, 14, 16, 21, 26],
    Manushya: [1, 3, 5, 10, 11, 19, 20, 24, 25],
    Rakshasa: [2, 8, 9, 13, 15, 17, 18, 22, 23]
  });
  /* yoni animal per nakshatra */
  var YONI = grp({
    Horse: [0, 23], Elephant: [1, 26], Sheep: [2, 7], Serpent: [3, 4], Dog: [5, 18],
    Cat: [6, 8], Rat: [9, 10], Cow: [11, 25], Buffalo: [12, 14], Tiger: [13, 15],
    Deer: [16, 17], Monkey: [19, 21], Mongoose: [20], Lion: [22, 24]
  });
  var YONI_ENEMY = [["Horse", "Buffalo"], ["Elephant", "Lion"], ["Sheep", "Monkey"],
    ["Serpent", "Mongoose"], ["Dog", "Deer"], ["Cat", "Rat"], ["Cow", "Tiger"]];
  function yoniEnemy(a, b) { return YONI_ENEMY.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); }); }
  /* rajju "rope" body-part per nakshatra */
  var RAJJU = grp({
    Head: [13, 4, 22], Neck: [5, 3, 14, 12, 21, 23], Belly: [2, 11, 6, 15, 24, 20],
    Waist: [7, 1, 10, 16, 25, 19], Feet: [0, 8, 9, 18, 17, 26]
  });
  /* 13 vedha (piercing) pairs */
  var VEDHA = [[0, 17], [1, 16], [2, 15], [3, 14], [5, 21], [6, 20], [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23], [4, 22]];
  function vedhaPair(a, b) { return VEDHA.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); }); }
  var SIGN_LORD = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];

  function tara(fromNak, toNak) { return ((toNak - fromNak) % N + N) % N + 1; }   /* 1..27 count */

  function porondam(bride, groom) {
    /* bride/groom: { nak: 0-26, rasi: 0-11, moonDeg: 0-30 (deg in the Moon's sign) } */
    var bN = bride.nak, gN = groom.nak, bR = bride.rasi, gR = groom.rasi;
    var out = [];

    /* 1. Nakshatra/Dina — count bride→groom, /9, remainders 2,4,6,8,0 favour */
    var dinaCount = tara(bN, gN), dr = dinaCount % 9;
    out.push({ key: "dina", name: "Nakshatra / Dina", ok: dr === 2 || dr === 4 || dr === 6 || dr === 8 || dr === 0,
      note: "health, longevity, prosperity", core: true });

    /* 2. Gana — same or Deva-Manushya best; Deva-Rakshasa the fail */
    var g1 = GANA[bN], g2 = GANA[gN];
    var ganaOk = g1 === g2 || !((g1 === "Deva" && g2 === "Rakshasa") || (g1 === "Rakshasa" && g2 === "Deva"));
    out.push({ key: "gana", name: "Gana", ok: ganaOk, note: "temperament (" + g1 + " / " + g2 + ")", core: true });

    /* 3. Mahendra — groom's star at 4,7,10,13,16,19,22,25 from bride's */
    var mh = tara(bN, gN);
    out.push({ key: "mahendra", name: "Mahendra", ok: [4, 7, 10, 13, 16, 19, 22, 25].indexOf(mh) >= 0, note: "progeny, protection" });

    /* 4. Stree-Deergha — bride→groom count > 7 (madhyamam+), best > 13 */
    out.push({ key: "stree", name: "Stree-Deergha", ok: tara(bN, gN) > 7, note: "bride's welfare, bond longevity" });

    /* 5. Yoni — fail only on a sworn-enemy animal pair */
    var y1 = YONI[bN], y2 = YONI[gN];
    out.push({ key: "yoni", name: "Yoni", ok: !yoniEnemy(y1, y2), note: "compatibility (" + y1 + " / " + y2 + ")", core: true });

    /* 6. Rasi (bhakuta) — avoid the 2/12 (diff 1,11) and 6/8 (diff 5,7) axes */
    var diff = ((gR - bR) % 12 + 12) % 12;
    out.push({ key: "rasi", name: "Rasi (bhakoot)", ok: [1, 5, 7, 11].indexOf(diff) < 0, note: "family unity, emotional bond", core: true });

    /* 7. Rasi-adhipathi — Moon-sign lords, mutual enmity fails */
    var l1 = SIGN_LORD[bR], l2 = SIGN_LORD[gR], maitriOk;
    if (l1 === l2) maitriOk = true;
    else if (window.VEDIC && window.VEDIC.relation) {
      var r1 = window.VEDIC.relation(l1.toLowerCase(), l2.toLowerCase());
      var r2 = window.VEDIC.relation(l2.toLowerCase(), l1.toLowerCase());
      maitriOk = !(r1 === "enemy" && r2 === "enemy");   /* mutual enmity = fail */
    } else maitriOk = true;
    out.push({ key: "maitri", name: "Rasi-adhipathi", ok: maitriOk, note: "lords' friendship (" + l1 + " / " + l2 + ")" });

    /* 8. Vasya — natural attraction/adversary by sign group (half-signs handled) */
    function vasya(rasi, deg) {
      if (rasi === 0 || rasi === 1) return "Quad";
      if (rasi === 8) return deg >= 15 ? "Quad" : "Human";        /* Sagittarius split */
      if (rasi === 9) return deg < 15 ? "Quad" : "Water";         /* Capricorn split */
      if (rasi === 2 || rasi === 5 || rasi === 6 || rasi === 10) return "Human";
      if (rasi === 3 || rasi === 11) return "Water";
      if (rasi === 4) return "Beast";
      if (rasi === 7) return "Insect";
      return "Human";
    }
    var v1 = vasya(bR, bride.moonDeg), v2 = vasya(gR, groom.moonDeg);
    /* the clear adversaries: wild beast preys on quadruped/human; water vs beast */
    var vasyaBad = (function (a, b) {
      var enemy = [["Beast", "Quad"], ["Beast", "Human"], ["Beast", "Water"], ["Water", "Beast"]];
      return enemy.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); });
    })(v1, v2);
    out.push({ key: "vasya", name: "Vasya", ok: !vasyaBad, note: "mutual attraction (" + v1 + " / " + v2 + ")" });

    /* 9. Rajju — SAME rope body-part is the serious dosha (the deal-breaker) */
    var rajjuSame = RAJJU[bN] === RAJJU[gN];
    out.push({ key: "rajju", name: "Rajju", ok: !rajjuSame, note: rajjuSame ? "SAME rajju (" + RAJJU[bN] + "), the tradition's most serious flag" : "different rope (" + RAJJU[bN] + " / " + RAJJU[gN] + ")", core: true, dealbreaker: true });

    /* 10. Vedha — antagonistic star pair */
    out.push({ key: "vedha", name: "Vedha", ok: !vedhaPair(bN, gN), note: "freedom from obstruction" });

    var score = out.filter(function (p) { return p.ok; }).length;
    var coreOk = out.filter(function (p) { return p.core && p.ok; }).length;
    var rajjuFail = !out.filter(function (p) { return p.key === "rajju"; })[0].ok;
    var grade = score >= 8 ? "Uttamam (excellent)"
      : (score >= 6 && coreOk >= 4) ? "Madhyamam (acceptable)"
      : score >= 5 ? "Madhyamam (borderline)"
      : "Adhamam (poor)";
    return { porondam: out, score: score, of: 10, grade: grade, rajjuFail: rajjuFail };
  }

  /* convenience: build the {nak,rasi,moonDeg} input from a Moon lon (deg, in
     the chart's SELECTED frame — not necessarily sidereal) */
  function fromMoon(moonLon) {
    var lon = ((moonLon % 360) + 360) % 360;
    return { nak: Math.floor(lon / (360 / 27)), rasi: Math.floor(lon / 30), moonDeg: lon % 30 };
  }

  window.PORONDAM = { compute: porondam, fromMoon: fromMoon };
})();
