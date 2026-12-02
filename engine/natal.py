#!/usr/bin/env python3
"""People's charts — natal snapshot from birth date + time + place.

Usage: natal.py 1995-06-15T08:30 6.93 79.85   (local-time  lat  lon; assumes
Sri Lanka UT+5:30 for the demo — proper TZ handling comes with the app)

Proves the personal chart layer: lagna (rising sign), sun/moon signs, whole-sign
houses. Swiss Ephemeris does the heavy lifting via swe.houses_ex.
"""
import sys
import swisseph as swe
from datetime import datetime, timedelta

FLAGS = swe.FLG_SIDEREAL | swe.FLG_MOSEPH
swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)

SIGNS = ["Mesha (Aries)", "Vrushabha (Taurus)", "Mithuna (Gemini)", "Kataka (Cancer)",
         "Sinha (Leo)", "Kanya (Virgo)", "Thula (Libra)", "Vruschika (Scorpio)",
         "Dhanu (Sagittarius)", "Makara (Capricorn)", "Kumbha (Aquarius)", "Meena (Pisces)"]
NAK = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu",
       "Pushya", "Ashlesha", "Magha", "P.Phalguni", "U.Phalguni", "Hasta", "Chitra",
       "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "P.Ashadha", "U.Ashadha",
       "Shravana", "Dhanishtha", "Shatabhisha", "P.Bhadrapada", "U.Bhadrapada", "Revati"]
GRAHAS = [("Sun", "Ravi", swe.SUN), ("Moon", "Sandu", swe.MOON),
          ("Mercury", "Budha", swe.MERCURY), ("Venus", "Sikura", swe.VENUS),
          ("Mars", "Kuja", swe.MARS), ("Jupiter", "Guru", swe.JUPITER),
          ("Saturn", "Senasuru", swe.SATURN), ("Rahu", "Rahu", swe.MEAN_NODE)]

local = datetime.fromisoformat(sys.argv[1] if len(sys.argv) > 1 else "1995-06-15T08:30")
lat = float(sys.argv[2]) if len(sys.argv) > 2 else 6.93     # Colombo
lon = float(sys.argv[3]) if len(sys.argv) > 3 else 79.85
ut = local - timedelta(hours=5, minutes=30)                  # SL is UT+5:30, no DST
jd = swe.julday(ut.year, ut.month, ut.day, ut.hour + ut.minute / 60)

# Whole-sign bhava (the Sri Lankan/traditional default): house 1 = the rising sign
cusps, ascmc = swe.houses_ex(jd, lat, lon, b'W', FLAGS)
asc = ascmc[0]
asc_sign = int(asc // 30)

print(f"Chart for {local:%Y-%m-%d %H:%M} local, lat {lat} lon {lon}  (sidereal Lahiri)")
print("-" * 60)
print(f"  Rising sign (lagna) : {asc % 30:5.2f}° {SIGNS[asc_sign]}")
print(f"  Rising nakshatra    : {NAK[int(asc // (360/27))]}")
print("-" * 60)
for en, si, pid in GRAHAS:
    xx, _ = swe.calc_ut(jd, pid, FLAGS)
    plon = xx[0]
    house = (int(plon // 30) - asc_sign) % 12 + 1            # whole-sign house
    print(f"  {en:8}({si:9}) {plon % 30:5.2f}° {SIGNS[int(plon // 30)]:22} "
          f"house {house:2}   {NAK[int(plon // (360/27))]}")
ketu = (swe.calc_ut(jd, swe.MEAN_NODE, FLAGS)[0][0] + 180) % 360
print(f"  {'Ketu':8}({'Ketu':9}) {ketu % 30:5.2f}° {SIGNS[int(ketu // 30)]:22} "
      f"house {(int(ketu // 30) - asc_sign) % 12 + 1:2}   {NAK[int(ketu // (360/27))]}")
print("-" * 60)
print("Moon sign + rising sign + houses = the personal layer a practitioner reads.")
