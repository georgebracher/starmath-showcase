/* Star Math shared core — stateless astronomy/frame helpers used by the sky
   map (app.js), the natal math (natal.js) and the decoder. One source of truth
   so the ayanāṁśa lookup and angle math can't drift between files. Pure: no
   DOM, no shared state. Must load before app.js / natal.js / decoder.js. */
(function () {
  "use strict";

  function norm(x) { return ((x % 360) + 360) % 360; }

  /* signed smallest difference a−b, in (−180, 180] */
  function wrapDiff(a, b) {
    var d = (a - b) % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  }

  /* unsigned separation of two longitudes, 0..180 */
  function angGap(a, b) {
    var d = Math.abs(a - b) % 360;
    return Math.min(d, 360 - d);
  }

  /* true angular separation of two ecliptic points (deg), using lon AND lat */
  function angSep(lon1, lat1, lon2, lat2) {
    var r = Math.PI / 180, b1 = lat1 * r, b2 = lat2 * r, dl = (lon1 - lon2) * r;
    var c = Math.sin(b1) * Math.sin(b2) + Math.cos(b1) * Math.cos(b2) * Math.cos(dl);
    return Math.acos(Math.max(-1, Math.min(1, c))) / r;
  }

  /* sidereal Lahiri ayanāṁśa (deg) from the shipped yearly true-ayanāṁśa table */
  function ayanAt(jd) {
    var t = window.AYAN, y = (jd - 2415020.5) / 365.25 + 1900;
    var i = Math.min(Math.max(Math.floor(y - t.y0), 0), t.vals.length - 2);
    return t.vals[i] + (t.vals[i + 1] - t.vals[i]) * Math.min(Math.max(y - t.y0 - i, 0), 1);
  }

  /* linear-interpolate a body's longitude off its own grid (handles 360 wrap).
     jd0 is the grid start; body carries {step, lons}. */
  function lonAt(body, jd0, jd) {
    var i = (jd - jd0) / body.step, n = body.lons.length;
    if (i <= 0) return body.lons[0];
    if (i >= n - 1) return body.lons[n - 1];
    var k = Math.floor(i), f = i - k, a = body.lons[k], b = body.lons[k + 1];
    return norm(a + wrapDiff(b, a) * f);
  }

  /* sidereal-variant offsets from the Lahiri-based data (deg) — single source */
  var SID_DELTA = { lahiri: 0, kp: 0.09685, raman: 1.44630, fagan: -0.88321 };

  /* JD -> "07 Jul 2026" — the one date formatter, shared by decoder + sky-today */
  function jdToStr(jd) {
    var d = new Date((jd - 2440587.5) * 86400000);
    return d.toUTCString().slice(5, 16);
  }
  /* HTML-escape — the ONE copy (was duplicated as esc/escapeHtml in 3 files) */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  window.SMCore = {
    jdToStr: jdToStr, esc: esc,
    norm: norm, wrapDiff: wrapDiff, angGap: angGap, angSep: angSep,
    ayanAt: ayanAt, lonAt: lonAt, SID_DELTA: SID_DELTA
  };
})();
