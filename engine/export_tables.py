#!/usr/bin/env python3
"""Interpolation tables for the on-device natal math → web/data/*.js.

- ayanamsa.js : window.AYAN — TRUE (nutation-included) sidereal Lahiri
  ayanamsa, yearly 1900–2101, so the natal chart de-precesses with the same
  ayanamsa the sky map embeds (was the mean value → ~6–13" inconsistency).
- apogee.js   : window.APOGEE — Swiss mean lunar apogee (Black Moon Lilith),
  SIDEREAL Lahiri, 10-day grid 1900–2101. Interpolated in natal.js instead of
  a truncated polynomial that drifted ~4–6' from Swiss.
"""
import os
import swisseph as swe

swe.set_ephe_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ephe"))
swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "web", "data"))
FL = swe.FLG_SWIEPH | swe.FLG_SIDEREAL

# --- ayanamsa.js : true ayanamsa, yearly 1900..2101 ---
Y0, Y1 = 1900, 2101
vals = []
for y in range(Y0, Y1 + 1):
    jd = swe.julday(y, 1, 1, 0.0)
    vals.append(round(swe.get_ayanamsa_ex_ut(jd, swe.FLG_SWIEPH)[1], 6))
with open(os.path.join(OUT, "ayanamsa.js"), "w") as f:
    f.write("window.AYAN={y0:%d,vals:[%s]};\n" % (Y0, ", ".join(str(v) for v in vals)))
print(f"ayanamsa.js: {len(vals)} yearly true-ayanamsa vals {Y0}-{Y1} (2026={vals[2026-Y0]})")

# --- apogee.js : sidereal mean apogee (Lilith), 10-day grid 1900..2101 ---
JD0 = swe.julday(1900, 1, 1, 0.0)
JD1 = swe.julday(2101, 1, 1, 0.0)
STEP = 10.0
lons, jd, n = [], JD0, 0
while jd <= JD1:
    lons.append(round(swe.calc_ut(jd, swe.MEAN_APOG, FL)[0][0], 3))
    jd += STEP
    n += 1
with open(os.path.join(OUT, "apogee.js"), "w") as f:
    f.write("window.APOGEE={jd0:%r,step:%r,lons:[%s]};\n"
            % (JD0, STEP, ",".join(str(v) for v in lons)))
print(f"apogee.js: {n} samples @ {STEP}d "
      f"({os.path.getsize(os.path.join(OUT, 'apogee.js'))/1024:.0f} KB)")

# --- chiron.js : sidereal Chiron (Black-centaur), 10-day grid 1900..2101 ---
# (natal.js interpolates window.CHIRON; needs ephe/seas_18.se1). Regenerated
# here so a data refresh can't leave the standalone Chiron table stale.
lons_c, jd, n = [], JD0, 0
while jd <= JD1:
    lons_c.append(round(swe.calc_ut(jd, swe.CHIRON, FL)[0][0], 3))
    jd += STEP
    n += 1
with open(os.path.join(OUT, "chiron.js"), "w") as f:
    f.write("window.CHIRON={jd0:%r,step:%r,lons:[%s]};\n"
            % (JD0, STEP, ",".join(str(v) for v in lons_c)))
print(f"chiron.js: {n} samples @ {STEP}d "
      f"({os.path.getsize(os.path.join(OUT, 'chiron.js'))/1024:.0f} KB)")
