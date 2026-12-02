#!/usr/bin/env python3
"""Export real sidereal-Lahiri positions for the web app's dial.

Writes web/data/sky.js — `window.SKY = {...}` (a script tag works over file://
and inlines cleanly; no fetch/CORS needed). The app linearly interpolates
between samples, so every body moves at its TRUE rate.

Sampling is SPEED-SCALED: each body's step is chosen so linear-interpolation
error stays under ~0.1° (sub-pixel on a phone dial, tight for quoted degrees).
Pluto barely moves, so daily samples were absurd; the Moon needs ~daily. This
lets the window be DECADES wide instead of a few years without bloating the
file. Window is configurable: SKY_Y0 / SKY_Y1 env vars (default below).
"""
import hashlib
import json
import math
import os
import swisseph as swe

swe.set_ephe_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ephe"))
swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)
FLAGS = swe.FLG_SIDEREAL | swe.FLG_MOSEPH
CHIRON_FLAGS = swe.FLG_SIDEREAL | swe.FLG_SWIEPH   # Moshier has no Chiron; use seas_18.se1

Y0 = int(os.environ.get("SKY_Y0", "1900"))
Y1 = int(os.environ.get("SKY_Y1", "2100"))
JD0 = swe.julday(Y0, 1, 1, 0.0)
JD1 = swe.julday(Y1, 1, 1, 0.0)

# key, English, Sinhala name, SE id, step (days). Steps are speed-scaled:
# fast bodies dense (interp error is what matters, not the raw rate), slow bodies
# coarse. Inner planets keep fine steps so retrograde STATIONS stay sharp.
BODIES = [
    ("moon",    "Moon",    "Sandu",    swe.MOON,       0.5),   # fastest; keep sharp (~1')
    ("mercury", "Mercury", "Budha",    swe.MERCURY,    1.0),   # retrograde stations
    ("venus",   "Venus",   "Sikura",   swe.VENUS,      1.5),
    ("sun",     "Sun",     "Ravi",     swe.SUN,        3.0),   # smooth, no stations
    ("mars",    "Mars",    "Kuja",     swe.MARS,       1.5),
    ("jupiter", "Jupiter", "Guru",     swe.JUPITER,    3.0),
    ("saturn",  "Saturn",  "Senasuru", swe.SATURN,     6.0),
    ("rahu",    "Rahu",    "Rahu",     swe.MEAN_NODE, 10.0),   # mean node ~ linear
    ("uranus",  "Uranus",  "Uranus",   swe.URANUS,    12.0),
    ("neptune", "Neptune", "Neptune",  swe.NEPTUNE,   24.0),
    ("pluto",   "Pluto",   "Pluto",    swe.PLUTO,     24.0),
    ("chiron",  "Chiron",  "Chiron",   swe.CHIRON,     6.0),   # eccentric
]

out = {"jd0": JD0, "jd1": JD1,
       # displayed reference: TRUE ayanamsa (with nutation) at a FIXED 2026-01-01,
       # independent of the data window.
       "ayanamsa_2026": round(swe.get_ayanamsa_ex_ut(swe.julday(2026, 1, 1, 0.0), swe.FLG_SWIEPH)[1], 6),
       "source": f"Swiss Ephemeris (pyswisseph {getattr(swe, 'version', '?')}), "
                 "sidereal Lahiri, Moshier", "bodies": []}

# verify each body's interp error stays in bounds (sample the midpoints)
def interp_err(pid, fl, step):
    worst = 0.0
    for i in range(0, int((JD1 - JD0) / step) - 1, max(1, int((JD1 - JD0) / step / 400))):
        a = swe.calc_ut(JD0 + i * step, pid, fl)[0][0]
        b = swe.calc_ut(JD0 + (i + 1) * step, pid, fl)[0][0]
        mid = swe.calc_ut(JD0 + (i + 0.5) * step, pid, fl)[0][0]
        d = ((b - a + 540) % 360) - 180          # wrapped
        lin = a + d * 0.5
        e = abs(((mid - lin + 540) % 360) - 180)
        worst = max(worst, e)
    return worst

for key, en, si, pid, step in BODIES:
    # ceil, not floor: floor left most bodies' final sample DAYS short of the
    # advertised jd1 (Neptune/Pluto 17d), so the client clamped and could shift a
    # boundary sign/nakshatra/ingress near the window end (audit 2026-07-22 P2).
    n = math.ceil((JD1 - JD0) / step) + 1
    assert JD0 + (n - 1) * step >= JD1, f"{key} does not bracket jd1"
    lons, lats = [], []
    for i in range(n):
        xx, _ = swe.calc_ut(JD0 + i * step, pid, CHIRON_FLAGS if key == "chiron" else FLAGS)
        lons.append(round(xx[0], 3))
        lats.append(round(xx[1], 3))
    body = {"key": key, "en": en, "si": si, "step": step, "lons": lons}
    if key != "rahu":              # node latitude is 0 by definition
        body["lats"] = lats
    out["bodies"].append(body)
    err = interp_err(pid, CHIRON_FLAGS if key == "chiron" else FLAGS, step)
    flag = "  <-- OVER 0.1deg" if err > 0.1 else ""
    print(f"  {en:8} {len(lons):6} @ {step:4}d   interp<= {err:.3f} deg{flag}")

# dataset GENERATION id: a content hash both files carry (the slicer copies it
# into sky-core.js). The app refuses to swap in a full grid whose gen differs
# from the booted core's — a stale cached sky.js from an older deploy could
# otherwise pair with new core assets (audit 2026-07-22 P2).
out["gen"] = hashlib.sha1(json.dumps(out, separators=(",", ":"), sort_keys=True).encode()).hexdigest()[:12]

path = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "data", "sky.js"))
os.makedirs(os.path.dirname(path), exist_ok=True)
with open(path, "w") as f:
    f.write("window.SKY=" + json.dumps(out, separators=(",", ":")) + ";\n")
print(f"   gen {out['gen']}")
kb = os.path.getsize(path) / 1024
print(f"-> {path}  window {Y0}-{Y1}  ({kb:.0f} KB raw)")
