#!/usr/bin/env python3
"""Precompute conjunction rarity for every graha pair → web/data/rarity.js.

One sweep of 1–3000 CE (daily), all bodies at once. For each pair (excluding
the Moon — it laps everything monthly, handled live in JS; and Rahu–Ketu —
locked at 180°, special-cased): detect longitude-conjunction events, refine
the TRUE sky separation (lon+lat) at each, then bucket tightness →
return periods. Events near now (2015–2040) kept for last/next display.
"""
import json, math, os
import swisseph as swe

FLAGS = swe.FLG_SIDEREAL | swe.FLG_MOSEPH
swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)

BODIES = [("mercury", swe.MERCURY), ("venus", swe.VENUS), ("sun", swe.SUN),
          ("mars", swe.MARS), ("jupiter", swe.JUPITER), ("saturn", swe.SATURN),
          ("uranus", swe.URANUS), ("neptune", swe.NEPTUNE), ("pluto", swe.PLUTO),
          ("rahu", swe.MEAN_NODE), ("ketu", None)]  # ketu derived
JD0, JD1 = swe.julday(1, 1, 1, 0.0), swe.julday(3000, 1, 1, 0.0)
SPAN_YR = (JD1 - JD0) / 365.25
NEAR0, NEAR1 = swe.julday(2015, 1, 1, 0.0), swe.julday(2040, 1, 1, 0.0)
THRESH = [3.0, 2.0, 1.0, 0.5, 0.25, 0.1]

_cache = {}
def lonlat(jd, key, pid):
    ck = (jd, key)
    if ck not in _cache:
        if key == "ketu":
            l, b = lonlat(jd, "rahu", swe.MEAN_NODE)
            _cache[ck] = ((l + 180.0) % 360.0, 0.0)
        else:
            xx, _ = swe.calc_ut(jd, pid, FLAGS)
            _cache[ck] = (xx[0], 0.0 if key == "rahu" else xx[1])
    return _cache[ck]

def true_sep(p1, p2):
    r = math.radians
    c = (math.sin(r(p1[1])) * math.sin(r(p2[1])) +
         math.cos(r(p1[1])) * math.cos(r(p2[1])) * math.cos(r(p1[0] - p2[0])))
    return math.degrees(math.acos(max(-1.0, min(1.0, c))))

def lon_sep(p1, p2):
    d = abs(p1[0] - p2[0]) % 360
    return min(d, 360 - d)

def wrap180(x):
    return ((x + 180.0) % 360.0) - 180.0

pairs = []
ids = dict(BODIES)
for i in range(len(BODIES)):
    for j in range(i + 1, len(BODIES)):
        a, b = BODIES[i][0], BODIES[j][0]
        if {a, b} == {"rahu", "ketu"}:
            continue
        # cum = net relative winding (retrograde loops cancel → true synodic
        # count); cross = raw longitude-alignments (for pairs that only
        # oscillate and never lap, e.g. Sun–Mercury). episodes = per-approach
        # min separation for the tightness buckets, deduped by time afterwards.
        pairs.append((a, b, {"episodes": [], "cum": 0.0, "cross": 0, "prev": None,
                             "in": False, "min": 999.0, "minjd": 0.0}))

jd = JD0
while jd < JD1:
    _cache.clear()
    pos = {k: lonlat(jd, k, p) for k, p in BODIES}
    for a, b, st in pairs:
        sgn = wrap180(pos[a][0] - pos[b][0])            # signed longitude gap
        if st["prev"] is not None:
            st["cum"] += wrap180(sgn - st["prev"])       # net winding (unwrapped)
            if st["prev"] * sgn < 0 and abs(st["prev"]) < 90 and abs(sgn) < 90:
                st["cross"] += 1                         # crossed conjunction (0°)
        st["prev"] = sgn
        if abs(sgn) < 4.0:
            st["in"] = True
            t = true_sep(pos[a], pos[b])
            if t < st["min"]:
                st["min"], st["minjd"] = t, jd
        elif st["in"]:
            mj, mv = st["minjd"], st["min"]               # refine the min to the hour
            for h in range(-36, 37, 3):
                j2 = st["minjd"] + h / 24.0
                v = true_sep(lonlat(j2, a, ids[a]), lonlat(j2, b, ids[b]))
                if v < mv:
                    mv, mj = v, j2
            st["episodes"].append((mj, mv))
            st["in"], st["min"] = False, 999.0
    jd += 1.0

# flush any pair still inside a conjunction window at the sweep end (else the
# final, open approach of a rare pair is silently dropped)
for a, b, st in pairs:
    if st["in"]:
        st["episodes"].append((st["minjd"], st["min"]))

out = {"span_yr": round(SPAN_YR, 1), "thresh": THRESH, "pairs": {}}
for a, b, st in pairs:
    key = "-".join(sorted([a, b]))
    # headline period: net winding if the pair actually laps (≥ half a lap
    # across the sweep), else raw crossings for oscillating pairs.
    net_rev = abs(st["cum"]) / 360.0
    freq_yr = SPAN_YR / net_rev if net_rev >= 0.5 else (
        SPAN_YR / st["cross"] if st["cross"] else None)
    # dedup episodes: merge approaches closer than 0.35·period → one season
    eps = sorted(st["episodes"])
    win = 0.35 * (freq_yr or 1e9) * 365.25              # merge window, days
    merged = []
    for mj, mv in eps:
        if merged and mj - merged[-1][0] < win:
            if mv < merged[-1][1]:
                merged[-1] = (mj, mv)                    # keep the tighter pass
        else:
            merged.append([mj, mv])
    total = len(merged)
    # ret_yr[th] = how often a pass AT LEAST this tight recurs = sweep span / count.
    # (The old freq_yr*total/c form re-derived the span as freq_yr*total, which
    # undercounts whenever nearby approaches were MERGED into one season above —
    # ~18% low for merge-heavy Mercury–Venus. Audit 2026-07-07.)
    ret_yr = []
    for th in THRESH:
        c = sum(1 for _, mv in merged if mv <= th)
        ret_yr.append(round(SPAN_YR / c, 1) if c else None)
    near = []
    for mj, mv in merged:
        if NEAR0 <= mj <= NEAR1:
            y, m, d, _ = swe.revjul(mj)
            near.append([round(mj, 2), round(mv, 3), f"{int(y)}-{int(m):02d}-{int(d):02d}"])
    out["pairs"][key] = {
        "n": total,
        "freq_yr": round(freq_yr, 2) if freq_yr else None,
        "ret_yr": ret_yr,
        "near": near,
    }

path = os.path.join(os.path.dirname(__file__), "..", "web", "data", "rarity.js")
with open(os.path.abspath(path), "w") as f:
    f.write("window.RARITY=" + json.dumps(out, separators=(",", ":")) + ";\n")
print("pairs:", len(pairs), "->", os.path.abspath(path),
      f"({os.path.getsize(os.path.abspath(path))/1024:.0f} KB)")
for k in ("neptune-pluto", "neptune-uranus", "saturn-jupiter", "jupiter-saturn",
          "mercury-venus", "mars-saturn"):
    if k in out["pairs"]:
        p = out["pairs"][k]
        print(f"  {k}: {p['n']} seasons, ~every {p['freq_yr']} yr")
