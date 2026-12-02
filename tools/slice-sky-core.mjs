/* Slice a small near-now core window out of the full web/data/sky.js so the app
   can BOOT on ~280KB instead of blocking on 5.6MB. The full grid is fetched in
   the background by data/sky-loader.js and swapped in. Pure data slice, no Swiss
   Ephemeris: core.lons[j] === full.lons[startIdx+j], same per-body step.

   ALIGNMENT (audit 2026-07-08 P1): bodies use DIFFERENT steps (0.5..24 days), and
   they all index off ONE global jd0. So (core.jd0 - full.jd0) must be a multiple
   of EVERY body's step, i.e. of the LCM of all steps (120d for the current set) —
   not 30d, which misaligned the 12/24-day outer planets by up to 0.36 deg. We
   compute the LCM, snap the window to it, assert every start/count is an exact
   integer, and cross-check core-vs-full interpolation before writing.
   Re-run after any engine re-export of sky.js:  node tools/slice-sky-core.mjs */
import { readFileSync, writeFileSync } from "node:fs";

const DATA = new URL("../web/data/", import.meta.url);
const raw = readFileSync(new URL("sky.js", DATA), "utf8");
const full = JSON.parse(raw.replace(/^\s*window\.SKY\s*=\s*/, "").replace(/;\s*$/, ""));

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a / gcd(a, b)) * b;
/* steps are multiples of 0.5; scale to integers, LCM, scale back */
const SCALE = 2;
const stepsI = full.bodies.map((b) => {
  const s = b.step * SCALE;
  if (!Number.isInteger(s)) throw new Error("unexpected fractional step " + b.step + " for " + b.key);
  return s;
});
const ALIGN = stepsI.reduce(lcm) / SCALE;            // 120 days for the current set

const nowJD = Date.now() / 86400000 + 2440587.5;
const SPAN = Math.ceil(3650 / ALIGN) * ALIGN;        // ~10y, snapped up to a multiple of ALIGN
const startOffset = Math.max(0, Math.floor((nowJD - 730 - full.jd0) / ALIGN) * ALIGN);  // now-2y, snapped
const coreJd0 = full.jd0 + startOffset;
const coreJd1 = Math.min(full.jd1, coreJd0 + SPAN);
const span = coreJd1 - coreJd0;

if (!full.gen) throw new Error("sky.js has no generation id — re-export with the current engine/export_web_data.py");

const core = {};
for (const k of Object.keys(full)) if (k !== "bodies") core[k] = full[k];   /* incl. gen: core+full must carry the SAME generation */
core.jd0 = coreJd0;
core.jd1 = coreJd1;
core.core = true;                                    // marker so the app refuses to "upgrade" with a core
core.bodies = full.bodies.map((b) => {
  if (!Number.isInteger(startOffset / b.step)) throw new Error("start misaligned for " + b.key + " step " + b.step);
  const startI = startOffset / b.step;
  const cnt = Math.round(span / b.step) + 1;
  const out = { key: b.key, en: b.en, si: b.si, step: b.step, lons: b.lons.slice(startI, startI + cnt) };
  if (b.lats) out.lats = b.lats.slice(startI, startI + cnt);
  return out;
});

/* PROOF: interpolate every body on both grids across the core window; they must
   agree to floating-point tolerance, else the slice is wrong. Mirrors SMCore.lonAt. */
function lonAt(lons, step, jd0, jd) {
  const i = (jd - jd0) / step, n = lons.length;
  if (i <= 0) return lons[0];
  if (i >= n - 1) return lons[n - 1];
  const k = Math.floor(i), f = i - k, a = lons[k], b = lons[k + 1];
  let d = b - a; if (d > 180) d -= 360; if (d < -180) d += 360;   // 360 wrap
  return ((a + d * f) % 360 + 360) % 360;
}
let worst = 0;
for (let bi = 0; bi < full.bodies.length; bi++) {
  const fb = full.bodies[bi], cb = core.bodies[bi];
  for (let jd = coreJd0; jd <= coreJd1; jd += 7) {
    const a = lonAt(fb.lons, fb.step, full.jd0, jd);
    const c = lonAt(cb.lons, cb.step, coreJd0, jd);
    let dd = Math.abs(a - c); if (dd > 180) dd = 360 - dd;
    worst = Math.max(worst, dd);
    if (dd > 1e-6) throw new Error("core/full mismatch " + fb.key + " @jd" + jd.toFixed(1) + " = " + dd.toFixed(6) + " deg");
  }
}

const js = "window.SKY=" + JSON.stringify(core) + ";";
writeFileSync(new URL("sky-core.js", DATA), js);

const y = (jd) => new Date((jd - 2440587.5) * 86400000).getUTCFullYear();
console.log("align", ALIGN + "d | core", y(coreJd0), "->", y(coreJd1),
  "|", (js.length / 1024).toFixed(0) + "KB vs", (raw.length / 1048576).toFixed(2) + "MB",
  "| worst core/full interp diff", worst.toExponential(2), "deg");
