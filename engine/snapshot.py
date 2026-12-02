#!/usr/bin/env python3
"""Snapshot of the whole sky at one instant — the core ephemeris call.

Usage:  snapshot.py [ISO-UTC]      e.g.  snapshot.py 2026-04-19T23:00
Prints a human table (sorted fast->slow to show nothing is static) and a
JSON blob the star-map/rarity engine can consume.
"""
import sys, json
import swisseph as swe
from datetime import datetime, timezone

FLAGS = swe.FLG_SIDEREAL | swe.FLG_MOSEPH | swe.FLG_SPEED
swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)

SIGNS = ["Mesha", "Vrushabha", "Mithuna", "Kataka", "Sinha", "Kanya", "Thula",
         "Vruschika", "Dhanu", "Makara", "Kumbha", "Meena"]
NAK = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu",
       "Pushya", "Ashlesha", "Magha", "P.Phalguni", "U.Phalguni", "Hasta", "Chitra",
       "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "P.Ashadha", "U.Ashadha",
       "Shravana", "Dhanishtha", "Shatabhisha", "P.Bhadrapada", "U.Bhadrapada", "Revati"]
GRAHAS = [("Sun", "Ravi", swe.SUN), ("Moon", "Sandu", swe.MOON),
          ("Mercury", "Budha", swe.MERCURY), ("Venus", "Sikura", swe.VENUS),
          ("Mars", "Kuja", swe.MARS), ("Jupiter", "Guru", swe.JUPITER),
          ("Saturn", "Senasuru", swe.SATURN), ("Rahu", "Rahu", swe.MEAN_NODE)]

arg = sys.argv[1] if len(sys.argv) > 1 else None
dt = datetime.fromisoformat(arg).replace(tzinfo=timezone.utc) if arg \
    else datetime.now(timezone.utc)
jd = swe.julday(dt.year, dt.month, dt.day, dt.hour + dt.minute / 60 + dt.second / 3600)


def entry(en, si, pid, flip=False):
    xx, _ = swe.calc_ut(jd, pid, FLAGS)
    lon = (xx[0] + 180) % 360 if flip else xx[0]
    spd = xx[3] if not flip else xx[3]
    span = 360 / 27
    return {"en": en, "si": si, "lon": round(lon, 4),
            "sign": SIGNS[int(lon // 30)], "deg": round(lon % 30, 4),
            "nak": NAK[int(lon // span)], "pada": int((lon % span) // (span / 4)) + 1,
            "speed": round(spd, 4), "retro": spd < 0}


rows = [entry(en, si, pid) for en, si, pid in GRAHAS]
rows.append(entry("Ketu", "Ketu", swe.MEAN_NODE, flip=True))
rows.sort(key=lambda r: -abs(r["speed"]))

print(f"Sky at {dt:%Y-%m-%d %H:%M} UT  (sidereal Lahiri)   —  fastest → slowest")
print("-" * 64)
for r in rows:
    mv = f"{r['speed']:+.3f}°/day"
    tag = "  ℞ retrograde" if r["retro"] else ""
    print(f"  {r['en']:8}({r['si']:9}) {r['deg']:6.2f}° {r['sign']:10} "
          f"{mv:>12}{tag}")
print("-" * 64)
print("JSON:")
print(json.dumps(rows))
