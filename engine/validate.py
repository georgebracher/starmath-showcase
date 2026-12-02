#!/usr/bin/env python3
"""Star Math Mansplained — sky-engine validation harness.

Sidereal zodiac, Lahiri ayanamsa, Moshier ephemeris (no data files needed).
Purpose: prove the real numbers before we build the app on top of them.
"""
import swisseph as swe
from datetime import datetime, timezone, timedelta

FLAGS = swe.FLG_SIDEREAL | swe.FLG_MOSEPH | swe.FLG_SPEED
swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)

SIGNS = ["Mesha (Aries)", "Vrushabha (Taurus)", "Mithuna (Gemini)", "Kataka (Cancer)",
         "Sinha (Leo)", "Kanya (Virgo)", "Thula (Libra)", "Vruschika (Scorpio)",
         "Dhanu (Sagittarius)", "Makara (Capricorn)", "Kumbha (Aquarius)", "Meena (Pisces)"]

NAK = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu",
       "Pushya", "Ashlesha", "Magha", "P.Phalguni", "U.Phalguni", "Hasta", "Chitra",
       "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "P.Ashadha", "U.Ashadha",
       "Shravana", "Dhanishtha", "Shatabhisha", "P.Bhadrapada", "U.Bhadrapada", "Revati"]

# (English, Sinhala name, Swiss Ephemeris id)
GRAHAS = [("Sun", "Ravi", swe.SUN), ("Moon", "Sandu", swe.MOON),
          ("Mercury", "Budha", swe.MERCURY), ("Venus", "Sikura", swe.VENUS),
          ("Mars", "Kuja", swe.MARS), ("Jupiter", "Guru", swe.JUPITER),
          ("Saturn", "Senasuru", swe.SATURN), ("Rahu", "Rahu", swe.MEAN_NODE)]


def jd_ut(dt):
    return swe.julday(dt.year, dt.month, dt.day,
                      dt.hour + dt.minute / 60 + dt.second / 3600)


def lon_of(jd, pid):
    xx, _ = swe.calc_ut(jd, pid, FLAGS)
    return xx[0], xx[3]  # longitude, longitude-speed (deg/day)


def dms(deg):
    d = int(deg); m = (deg - d) * 60; s = (m - int(m)) * 60
    return f"{d}°{int(m):02d}'{int(s):02d}\""


def sign_str(lon):
    return f"{dms(lon % 30):>10} {SIGNS[int(lon // 30)]}"


def nak_str(lon):
    span = 360 / 27
    ni = int(lon // span)
    pada = int((lon % span) // (span / 4)) + 1
    return f"{NAK[ni]} p{pada}"


def sep(a, b):
    d = abs(a - b) % 360
    return min(d, 360 - d)


def _shipped_ayan_close(ay26):
    """web/data/ayanamsa.js year-2026 value must track the live computation."""
    import os, re
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "data", "ayanamsa.js")
    try:
        src = open(p).read()
        y0 = int(re.search(r'y0["\']?\s*:\s*(\d+)', src).group(1))
        vals = [float(v) for v in re.search(r'vals["\']?\s*:\s*\[([^\]]+)\]', src).group(1).split(",")]
        return abs(vals[2026 - y0] - ay26) <= 0.01
    except Exception:
        return False


import sys
FAILS = []
def gate(name, ok, detail=""):
    """A check that can actually fail the run (audit 2026-07-07: this script
    used to be print-only — a wrong SIDM constant or a stale table sailed
    through with exit 0)."""
    print(("   PASS  " if ok else "   FAIL  ") + name + ("  [" + detail + "]" if detail else ""))
    if not ok:
        FAILS.append(name)

line = "=" * 68
print(line)
print("STAR MATH — sky engine check | sidereal Lahiri | Moshier ephemeris")
print("pyswisseph", getattr(swe, "version", "?"))
print(line)

# 1) ayanamsa validation
print("Lahiri ayanamsa (validates the KB; 24°07' would be the KP value = wrong):")
for y in (2000, 2020, 2026):
    jd = swe.julday(y, 1, 1, 0.0)
    print(f"   {y}-01-01 00:00 UT :  {dms(swe.get_ayanamsa_ut(jd))}")
ay26 = swe.get_ayanamsa_ut(swe.julday(2026, 1, 1, 0.0))
gate("Lahiri ayanamsa 2026 in [24.20, 24.25]", 24.20 <= ay26 <= 24.25, f"{ay26:.5f}")
gate("shipped ayanamsa.js agrees (<=0.01 deg)", _shipped_ayan_close(ay26))
print("-" * 68)

# 2) grahas right now
now = datetime.now(timezone.utc)
jd = jd_ut(now)
print(f"Grahas at {now:%Y-%m-%d %H:%M} UT (sidereal Lahiri):")
for en, si, pid in GRAHAS:
    lon, spd = lon_of(jd, pid)
    rx = " ℞x" if spd < 0 else ""
    print(f"   {en:8}({si:9}) {sign_str(lon):24}  {nak_str(lon):14}{rx}")
ketu = (lon_of(jd, swe.MEAN_NODE)[0] + 180) % 360
print(f"   {'Ketu':8}({'Ketu':9}) {sign_str(ketu):24}  {nak_str(ketu):14}")
print("-" * 68)

# 3) Mars-Saturn conjunction finder, 2024-2027
print("Closest Mars (Kuja) – Saturn (Senasuru) line-up, 2024–2027:")
start = datetime(2024, 1, 1, tzinfo=timezone.utc)
mn, mnjd = 999.0, None
for i in range(0, 366 * 4):
    j = jd_ut(start + timedelta(days=i))
    s = sep(lon_of(j, swe.MARS)[0], lon_of(j, swe.SATURN)[0])
    if s < mn:
        mn, mnjd = s, j
for h in range(-48, 49):            # refine to the hour
    j = mnjd + h / 24.0
    s = sep(lon_of(j, swe.MARS)[0], lon_of(j, swe.SATURN)[0])
    if s < mn:
        mn, mnjd = s, j
yy, mm, dd, ut = swe.revjul(mnjd)
mlon = lon_of(mnjd, swe.MARS)[0]
slon = lon_of(mnjd, swe.SATURN)[0]
print(f"   Date   : {int(yy)}-{int(mm):02d}-{int(dd):02d}  ~{ut:04.1f}h UT")
print(f"   Mars   : {sign_str(mlon)}  {nak_str(mlon)}")
print(f"   Saturn : {sign_str(slon)}  {nak_str(slon)}")
print(f"   Gap    : {dms(mn)}   ({mn:.3f}°)")
gate("Mars–Saturn 2024–2027 closest pass < 0.2° (2024-04 conj)", mn < 0.2, f"{mn:.3f}")
print("-" * 68)

# 4) Sinhala/Tamil New Year 2026 - Sun ingress into Mesha (sidereal 0 deg Aries)
print("Sinhala/Tamil New Year 2026 — Sun enters Mesha (sidereal 0° Aries):")
apr = datetime(2026, 4, 10, tzinfo=timezone.utc)
prev, cross = None, None
for i in range(0, 8 * 24):
    d = apr + timedelta(hours=i)
    lon = lon_of(jd_ut(d), swe.SUN)[0]
    if prev is not None and prev > 350 and lon < 10:
        cross = d
        break
    prev = lon
if cross:
    slk = cross + timedelta(hours=5, minutes=30)
    print(f"   Ingress ~ {cross:%Y-%m-%d %H:%M} UT  =  {slk:%Y-%m-%d %H:%M} Sri Lanka (UT+5:30)")
    print("   (published Aluth Avurudda 2026 falls ~14 April — cross-check)")
gate("Sun→Mesha ingress found and lands 13–15 April 2026", bool(cross) and cross.month == 4 and 13 <= cross.day <= 15)
print("-" * 68)

# 5) nekath sprint T1: web/nekath.js sunTimes vs swe.rise_trans (Moshier).
# Gates the SHIPPED JS (run in node, same single source the app loads — no
# python port to drift) against Swiss rise/set for 4 app cities across both
# solstices, an equinox and a DST boundary. Tolerance 2 minutes. The rahu
# kalaya / yamaganda / gulika grid (T2) divides sunrise→sunset into 8, so a
# bad rise/set poisons every window downstream — this is the layer to gate.
print("Nekath T1 — web/nekath.js sunrise/sunset vs Swiss (2 min tolerance):")
import json, subprocess, os
NEK = os.path.join(os.path.dirname(__file__), "..", "web", "nekath.js")
CITIES = [  # name, lat, lon (east+)  — all in the app's PLACE_LIST
    ("Colombo", 6.93, 79.85),
    ("London", 51.51, -0.13),
    ("Singapore", 1.35, 103.82),
    ("Perth", -31.95, 115.86),
]
DATES = [  # Jun solstice, Dec solstice, Mar equinox, EU DST switch day
    ("2026-06-21", 2026, 6, 21),
    ("2026-12-21", 2026, 12, 21),
    ("2027-03-20", 2027, 3, 20),
    ("2026-03-29", 2026, 3, 29),  # clocks change; UT math must not care
]
# anchor BOTH sides to the same LOCAL calendar day at each longitude (a noon-UT
# anchor is nearly local midnight in Perth — JS and Swiss compared different
# days' sunrises, Δ ~1439 min). JS gets local-noon jd; Swiss searches from
# local midnight. This is also T2's real semantics: a local day → its windows.
node_req = json.dumps([
    [lat, lon, swe.julday(y, m, d, 12.0) - lon / 360.0]
    for _, lat, lon in CITIES for _, y, m, d in DATES
])
node_out = subprocess.run(
    ["node", "--input-type=module", "-e",
     "import('file://' + process.argv[1]).then(() => {"
     "  const req = JSON.parse(process.argv[2]);"
     "  console.log(JSON.stringify(req.map(([lat, lon, jd]) => globalThis.NEKATH.sunTimes(jd, lat, lon))));"
     "});",
     os.path.abspath(NEK), node_req],
    capture_output=True, text=True, timeout=30)
gate("nekath.js loads in node and returns sunTimes", node_out.returncode == 0 and node_out.stdout.strip().startswith("["),
     (node_out.stderr or "").strip()[:80])
if node_out.returncode == 0:
    js = json.loads(node_out.stdout)
    worst = 0.0
    ix = 0
    for cn, lat, lon in CITIES:
        for dn, y, m, d in DATES:
            r = js[ix]; ix += 1
            geo = [lon, lat, 0.0]
            local_mid = swe.julday(y, m, d, 0.0) - lon / 360.0   # local midnight, UT
            _, (sw_rise, *_r) = swe.rise_trans(local_mid, swe.SUN, swe.CALC_RISE | swe.FLG_MOSEPH, geo)
            _, (sw_set, *_s) = swe.rise_trans(local_mid, swe.SUN, swe.CALC_SET | swe.FLG_MOSEPH, geo)
            dr = abs(r["rise"] - sw_rise) * 1440.0
            ds = abs(r["set"] - sw_set) * 1440.0
            worst = max(worst, dr, ds)
            print(f"   {cn:8} {dn}  rise Δ{dr:5.2f}m  set Δ{ds:5.2f}m")
            gate(f"sunTimes {cn} {dn} within 2 min of Swiss", dr <= 2.0 and ds <= 2.0, f"rise {dr:.2f}m set {ds:.2f}m")
    print(f"   worst delta: {worst:.2f} min")
    # polar edge: Longyearbyen mid-June has no sunset — must be null, not NaN
    polar = subprocess.run(
        ["node", "--input-type=module", "-e",
         "import('file://' + process.argv[1]).then(() => {"
         "  const t = globalThis.NEKATH.sunTimes(" + repr(swe.julday(2026, 6, 21, 12.0)) + ", 78.22, 15.65);"
         "  console.log(JSON.stringify(t));"
         "});",
         os.path.abspath(NEK)],
        capture_output=True, text=True, timeout=30)
    pj = json.loads(polar.stdout) if polar.returncode == 0 else {}
    gate("polar midnight-sun day returns null rise/set (never NaN)",
         polar.returncode == 0 and pj.get("rise") is None and pj.get("set") is None and pj.get("noon"),
         polar.stdout.strip()[:60])
print(line)
print("validate: " + ("FAILED (" + ", ".join(FAILS) + ")" if FAILS else "PASSED"))
sys.exit(1 if FAILS else 0)
