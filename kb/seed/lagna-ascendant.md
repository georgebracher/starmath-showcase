# Lagna — the rising sign & its computation

The **lagna** (ලග්නය, *lagnaya*; Sanskrit *lagna*, "attached / the point of contact") is
the **ascendant**: the point of the ecliptic crossing the **eastern horizon** at the
moment and place of birth, and by extension the **sign that contains that point** — the
"rising sign." In Jyotiṣa it is described as "the first moment of contact between the
soul and its new life" and it anchors the whole chart: the lagna's sign becomes **house 1**,
every other house counts from it, and lagna-dependent structures (lordships, kendra
placements, Rāja-yogas) all key off it
([Wikipedia — Lagna](https://en.wikipedia.org/wiki/Lagna)). Sri Lankan practice uses
**whole-sign houses**, so the lagna's *sign* — not its exact degree — defines house 1
(see [rasi.md](rasi.md) §"Sri-Lanka-specific practice"). Everyday Sinhala astrology is
keyed to it: daily **ලග්න පලාපල** (*lagna palapala*) columns give predictions for each of
the twelve lagnas — මේෂ ලග්න, වෘෂභ ලග්න, … — by ascendant, not by Sun sign
([litha.lk — lagna palapala](https://litha.lk/lagnaPalapala/index.php)).

This note covers what the lagna is, why it needs birth **time** and **place**, how fast
it moves, and the full computation chain (JD → sidereal time → tropical ascendant →
sidereal lagna). Sign boundaries and Sinhala sign names live in [rasi.md](rasi.md); the
ayanamsa model lives in [sidereal-lahiri.md](sidereal-lahiri.md); janma nakshatra in
[nakshatra.md](nakshatra.md). All computed values below use the pinned engine,
**Swiss Ephemeris via `pyswisseph 2.10.03`**, matching the sibling notes.

---

## TL;DR — app-critical numbers

| Fact | Value | Note |
|---|---|---|
| Lagna cycle | all 12 signs per **sidereal day = 23h 56m 4.1s** | ≈ 4 min earlier each civil day |
| Average time per sign | **≈ 2 h** (23.93 h ÷ 12 ≈ 1 h 59.7 m) | varies by sign & latitude |
| Range at Colombo (6.93°N) | **1 h 45 m – 2 h 10 m** per sign | engine-computed, §3 |
| Lagna speed at Colombo | **13.7–17.3 arcmin per clock minute** (mean 15.0′) | ≈ **1° per 4 min** |
| 15-min birth-time error | shifts lagna **3.4°–4.3°** → **~11–14 % chance of wrong sign** | engine-computed |
| Mean obliquity at J2000 | **23°26′21.4″ = 23.439279°** (IAU 2006: 84381.406″) | engine mean ε at JD 2451545.0 |
| Tropical asc formula | `Asc = atan2( cos θ, −(sin θ·cos ε + tan φ·sin ε) )` , θ = RAMC | validated 0.0000″ vs SE, §4 |
| Sidereal lagna | `(tropical_asc − ayanamsa) mod 360` | Lahiri — see [sidereal-lahiri.md](sidereal-lahiri.md) |
| Engine call | `swe.houses_ex(jd_ut, lat, lon, b'W', swe.FLG_SIDEREAL)` → `ascmc[0]` | **after** `set_sid_mode(SIDM_LAHIRI)` |
| Un-set gotcha | without `set_sid_mode`, `FLG_SIDEREAL` defaults to **Fagan/Bradley** (~53′ off) | [pyswisseph docs](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/house_cusp_calculation.rst) |
| Colombo | **6.9271°N, 79.8612°E** (6.927079, 79.861244) | [geodatos](https://www.geodatos.net/en/coordinates/sri-lanka/colombo) |
| Sri Lanka clock now | **UTC+5:30, no DST** (since 2006-04-15) | [IANA tzdata](https://github.com/eggert/tz/blob/main/asia) |
| Clock trap | births **1996-05-25 → 2006-04-15 were UTC+6:30 / +6:00**, wartime 1942–45 +6/+6:30 | §2.3 — can flip the lagna sign |

---

## 1. What the lagna is (plain English)

Stand facing east at the moment of birth. The zodiac is a belt of sky (the ecliptic)
that wheels overhead as the Earth turns; at any instant, one point of that belt is
exactly on the eastern horizon, in the act of rising. That point is the lagna degree,
and the sign it falls in is the **rising sign / udaya lagna** — "the Zodiac Sign rising
at the Eastern horizon" ([Drik Panchang — Udaya Lagna, Colombo](https://www.drikpanchang.com/muhurat/lagna.html?geoname-id=1248991),
[Wikipedia — Lagna](https://en.wikipedia.org/wiki/Lagna)).

Why it matters in the system:

- **It is house 1.** In the Sri Lankan whole-sign scheme, the lagna's sign is the first
  house (*bhava*) and the remaining eleven signs are houses 2–12 in zodiacal order —
  so the lagna decides *which* planets land in *which* houses
  ([rasi.md](rasi.md); [Wikipedia — Lagna](https://en.wikipedia.org/wiki/Lagna)).
- **It defines the lordships.** The ruler of the lagna sign is the **lagna lord**
  (*lagnādhipati*), "the ruler of the horoscope"; whether any given planet is a benefic
  or malefic *for this chart*, and whether combinations count as Rāja-yogas, is decided
  from the lagna ([conjunctions-aspects-yogas.md](conjunctions-aspects-yogas.md) §7;
  [Wikipedia — Lagna](https://en.wikipedia.org/wiki/Lagna)).
- **It is the fastest-moving chart factor.** Planets take days–years to change sign;
  the lagna changes sign roughly every two hours, running through all twelve signs
  every day ([Wikipedia — Lagna](https://en.wikipedia.org/wiki/Lagna)). That is exactly
  why it is the personal fingerprint of a birth moment — and why it is the first thing
  destroyed by a sloppy birth time.
- **Sri Lankan identity marker.** Sinhala daily/weekly horoscope columns are organised
  by lagna (*lagna palapala*, "lagna results"), each section applying "පොදුවේ"
  (generally) to people of that lagna
  ([litha.lk](https://litha.lk/lagnaPalapala/index.php)); Sri Lankan portals offer lagna
  calculators from birth date-time-place ([porondama.com/lagna](https://porondama.com/lagna)).

**Mansplain hook:** the Sun sign only needs a birthday because the Sun crawls one sign
per month. The lagna needs the *clock time* and the *town* because the Earth's spin
replays the entire zodiac past the eastern horizon every 23 h 56 m.

---

## 2. Why birth TIME and PLACE both matter

### 2.1 Time — the ~2-hour clock

The Earth rotates once relative to the stars in a **sidereal day, 23 h 56 m 4.1 s**
([Wikipedia — Sidereal time](https://en.wikipedia.org/wiki/Sidereal_time)), so all
twelve signs rise in that period — about **2 hours per sign** on average, and ~4 minutes
earlier by the civil clock each day. Engine-measured at Colombo, the ascendant degree
advances **13.7–17.3 arcmin per minute of clock time** (mean 15.0′), i.e. **≈ 1° every
4 minutes**. Consequences (all engine-computed at Colombo, 2026):

| Birth-time error | Lagna shift | Risk |
|---|---|---|
| 1 min | ~14–17′ | negligible for the sign, matters for exact-degree work |
| 4 min | ~1° | navamsa/pada-level effects |
| 15 min | **3.4°–4.3°** | **~11–14 % chance the lagna *sign* is wrong** |
| 1 h | ~14°–17° | roughly a coin-flip on the sign |
| 2 h | ~30° | essentially always the next sign |

### 2.2 Place — longitude and latitude

- **Longitude** sets local sidereal time: moving **1° east advances the lagna ~0.92°**
  at the same UT instant (engine-computed at Colombo; 1° of longitude = 4 minutes of
  Earth-rotation — [USNO — sidereal time](https://aa.usno.navy.mil/faq/GAST)).
- **Latitude** tilts the horizon against the ecliptic, changing *which* point rises:
  at the same instant the ascendant at the equator vs Colombo (6.93°N) differs by
  **2°45′54″** (engine-computed).
- **Within Sri Lanka** the effect is city-sized but real (same instant, vs Colombo):
  **Kandy +34′, Galle +41′, Jaffna −58′** (engine-computed). Near a sign cusp, ~1°
  matters, so the app should geocode the actual birth town, not default everything to
  Colombo.

### 2.3 The Sri Lankan clock trap (APP-CRITICAL)

The lagna computation needs **UT**, and Sri Lankan wall clocks have *not* always been
UTC+5:30. The full IANA `Asia/Colombo` history
([tzdata `asia` file](https://github.com/eggert/tz/blob/main/asia);
[Wikipedia — Time in Sri Lanka](https://en.wikipedia.org/wiki/Time_in_Sri_Lanka)):

| Period | Offset | Note |
|---|---|---|
| pre-1880 | +5:19:24 | local mean time |
| 1880 → 1906 | +5:19:32 | "MMT", Moratuwa Mean Time |
| 1906 → 1942-01-05 | **+5:30** | standard adopted |
| 1942-01-05 → 1942-09 | **+6:00** | wartime +0:30 saving |
| 1942-09 → 1945-10-16 02:00 | **+6:30** | wartime +1:00 saving |
| 1945-10-16 → 1996-05-25 | **+5:30** | |
| 1996-05-25 → 1996-10-26 00:30 | **+6:30** | power-crisis change |
| 1996-10-26 → 2006-04-15 00:30 | **+6:00** | |
| 2006-04-15 → now | **+5:30** | current SLST, **no DST** |

Worked failure (engine-computed): a birth recorded **06:00, 15 June 2000, Colombo**.
Assume the modern +5:30 and the sidereal lagna is **60°36′ = Mithuna**; use the correct
offset for that date (+6:00) and it is **53°36′ = Vrushabha**. A silent half-hour
assumption flips the rising sign entirely. **Rule for the app: convert wall-clock →
UT through the IANA `Asia/Colombo` history (any tz library does this), never through a
hard-coded +5:30.** Births 1996–2006 and 1942–45 are the danger zones.

---

## 3. How fast each sign rises — durations by latitude

Signs do **not** rise for equal times: equal 30° arcs of the ecliptic cross the horizon
in unequal times because of the Earth's axial tilt, and the inequality grows with
latitude ([Wikipedia — Ascendant](https://en.wikipedia.org/wiki/Ascendant)). Engine-computed
durations of each **sidereal (Lahiri) sign** on the eastern horizon, 2026-01-01
(constant to the minute over years at a fixed latitude):

| Rising sign | Equator 0° | **Colombo 6.93°N** | London 51.5°N |
|---|---|---|---|
| Mesha (Aries) | 1:57 | 1:52 | 1:04 |
| Vrushabha (Taurus) | 2:07 | 2:05 | 1:37 |
| Mithuna (Gemini) | 2:09 | **2:10** | 2:23 |
| Kataka (Cancer) | 2:01 | 2:05 | 2:48 |
| Sinha (Leo) | 1:52 | 1:58 | 2:51 |
| Kanya (Virgo) | 1:51 | 1:56 | 2:50 |
| Thula (Libra) | 1:57 | 2:02 | 2:51 |
| Vrushchika (Scorpio) | 2:07 | 2:10 | 2:37 |
| Dhanu (Sagittarius) | 2:09 | 2:08 | 1:55 |
| Makara (Capricorn) | 2:01 | 1:57 | 1:14 |
| Kumbha (Aquarius) | 1:52 | 1:47 | 0:54 |
| Meena (Pisces) | 1:51 | **1:45** | 0:51 |
| **Total** | 23.93 h | 23.93 h | 23.93 h |

Independent cross-check: Drik Panchang's published **Udaya Lagna table for Colombo**
(2026-07-04) shows Mithuna 04:45–06:55 (**2 h 10 m**), Karka 06:55–09:01 (**2 h 06 m**),
Tula 12:55–14:57 (**2 h 02 m**) — matching the engine to the minute
([Drik Panchang — Colombo lagna table](https://www.drikpanchang.com/muhurat/lagna.html?geoname-id=1248991)).

**Reading the table:**

- **Near the equator the lagna is well-behaved.** At Colombo every sign takes 1:45–2:10;
  "about two hours per sign" is genuinely true for Sri Lanka. Even at the exact equator
  durations are *not* identical (1:51–2:09) because equal ecliptic arcs span unequal
  arcs of right ascension — that residual is pure obliquity, not latitude.
- **At high latitudes it degrades badly** (short vs long ascension): London's Meena
  rises in 51 minutes while Sinha takes 2 h 51 m; at St Petersburg the spread is
  0:35 vs 3:20, and beyond the (ant)arctic circles (|φ| > 90° − ε ≈ 66°34′) the
  ecliptic can fail to intersect the horizon cleanly, the ascendant function becomes
  discontinuous, and quadrant house systems like Placidus break down
  ([Wikipedia — Ascendant](https://en.wikipedia.org/wiki/Ascendant)). Sri Lanka
  (5.9°–9.8°N) never comes near this; the app only needs the guard if it accepts
  worldwide birthplaces.

---

## 4. The computation, step by step

The chain: **wall clock → UT → Julian Day → Greenwich sidereal time → local sidereal
time (RAMC) → tropical ascendant → subtract ayanamsa → sidereal lagna → sign.**
Every step below is reproduced by the engine; the worked example is
**2026-01-01, 06:00 SLST (UTC+5:30), Colombo 6.9271°N 79.8612°E**.

### Step 1 — wall clock → UT → Julian Day

06:00 SLST − 5:30 = **00:30 UT**, so `jd_ut = swe.julday(2026, 1, 1, 0.5)` =
**2461041.520833**. (Use the IANA tz history of §2.3 for the offset, and note
`swe.julday` wants **UT hours as a decimal**, Gregorian calendar.)

### Step 2 — Greenwich sidereal time (GMST)

Sidereal time is the Earth's rotation angle against the stars. The USNO approximation
([USNO FAQ — sidereal time](https://aa.usno.navy.mil/faq/GAST)):

```
GMST = (6.697375 + 0.065709824279·D0 + 1.0027379·H + 0.0000258·T²) mod 24  [hours]
   D0 = JD_previous_midnight − 2451545.0 ,  H = UT hours since midnight,
   T  = D/36525 (centuries since J2000)
```

USNO states ~0.1 s typical accuracy (max 0.432 s over 2000–2100); for the example it
gives 7.212092 h vs the engine's **`swe.sidtime(jd)` = 7.212184 h** (−0.33 s — inside
the stated bound). **The app should use `swe.sidtime` (or just read ARMC out of the
houses call, step 3) — the formula is for intuition and unit tests only**
([pyswisseph — sidereal time](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/sidereal_time.rst)).

### Step 3 — local sidereal time → RAMC

Add the east longitude in hours ([USNO](https://aa.usno.navy.mil/faq/GAST)):

```
LST  = (GMST + λ_east/15) mod 24        = (7.212184 + 79.8612/15) mod 24 = 12.536264 h
RAMC = LST × 15                          = 188.043959° = 188°02′38.3″
```

RAMC ("right ascension of the midheaven") is the same quantity Swiss Ephemeris returns
as `ascmc[2]`; the manual value above matches the engine's ARMC to **1×10⁻¹⁰ arcsec**.

### Step 4 — obliquity of the ecliptic (ε)

The horizon-to-ecliptic geometry needs the Earth's axial tilt. At **J2000.0 the mean
obliquity is 23°26′21.4″** (IAU 2006 constant 84381.406″ = 23.439279°; the older IAU
1980 value was 84381.448″ = 23.4392911° — 0.04″ apart, irrelevant at app precision)
([Wikipedia — Axial tilt](https://en.wikipedia.org/wiki/Axial_tilt),
[Wikipedia — Ascendant](https://en.wikipedia.org/wiki/Ascendant)). It decreases
~0.47″/yr; the engine's **obliquity of date** for 2026-01-01 is mean 23°26′09.2″, true
(with nutation) **23°26′17.3″**. Get it from the engine —
`swe.calc_ut(jd, swe.ECL_NUT)` returns true ε in `[0]` and mean ε in `[1]` — rather
than hard-coding the J2000 constant, though the drift is only ~12″ per 26 years.

### Step 5 — tropical ascendant

The closed-form ascendant, with θ = RAMC, ε = true obliquity of date, φ = geographic
latitude ([Wikipedia — Ascendant](https://en.wikipedia.org/wiki/Ascendant) gives the
arctan form; the atan2 arrangement below was **validated against `swe.houses` to
0.0000″ maximum error over a full day at both 6.9°N and 51.5°N** with the engine):

```
Asc_tropical = atan2( cos θ , −( sin θ·cos ε + tan φ·sin ε ) )   mod 360
```

> ⚠️ **180° trap.** The equivalent textbook form
> `arctan( −cos θ / (sin θ·cos ε + tan φ·sin ε) )` needs explicit quadrant rules, and
> the "obvious" atan2 arrangement `atan2(−cos θ, sin θ·cos ε + tan φ·sin ε)` returns
> the **descendant** (the point setting in the west, exactly 180° off) — reproduced in
> testing. The arrangement shown above lands on the eastern intersection in all
> quadrants. If rolling your own, always regression-test against `swe.houses`.

For the example: **Asc_tropical = 274.622740° = 274°37′21.9″**.

### Step 6 — subtract the ayanamsa → sidereal lagna

```
lagna = (Asc_tropical − ayanamsa) mod 360
      = (274°37′21.9″ − 24°13′18.5″)  = 250°24′03.3″
```

with the Lahiri (with-nutation) ayanamsa for that instant, 24.221812°
(model, values, and the with/without-nutation subtlety:
[sidereal-lahiri.md](sidereal-lahiri.md)). Verified: this manual subtraction agrees
with the engine's direct sidereal ascendant to **0.0 arcsec**.

### Step 7 — sign

`sign_index = floor(250.400928 / 30) = 8` → **Dhanu (Sagittarius), 10°24′ into the
sign** — this birth is *Dhanu lagnaya* (ධනු ලග්නය). Boundaries and names:
[rasi.md](rasi.md).

**Second worked example** (same recipe, J2000 era): 2000-01-01 06:00 SLST Colombo →
JD 2451544.520833, GMST 7.165652 h, RAMC 187°20′45.5″, tropical asc 273°58′44.3″,
ayanamsa 23°51′11.5″, **sidereal lagna 250°07′33″ = Dhanu 10°08′**.

**Sunrise sanity check (nice teaching point):** the Sun rides *on* the ecliptic, so at
the moment the Sun's centre crosses the true horizon, the rising point of the ecliptic
*is the Sun* — at sunrise, **lagna = Sun's longitude**, and dawn births put the Sun in
house 1. Engine: Colombo 2026-01-01 sunrise 06:21, Sun 280.61° vs ascendant 279.71°
tropical — the 0.9° gap is because `swe.rise_trans` reports refracted upper-limb
sunrise, a few minutes before the geometric crossing. Both worked examples above
(06:00, just before sunrise) landing in Dhanu while the early-January Sun sits in
sidereal Dhanu is the same fact seen from the other side.

---

## 5. Swiss Ephemeris implementation

### 5.1 The call

```python
import swisseph as swe

swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)       # MUST come first — see gotcha below
jd = swe.julday(2026, 1, 1, 0.5)              # 06:00 SLST = 00:30 UT

cusps, ascmc = swe.houses_ex(jd, 6.9271, 79.8612, b'W', swe.FLG_SIDEREAL)

lagna_lon  = ascmc[0]                         # 250.400928°  (sidereal, Lahiri)
lagna_sign = int(lagna_lon // 30)             # 8 -> Dhanu
mc, armc   = ascmc[1], ascmc[2]
```

Arguments: `houses_ex(tjdut, lat, lon, hsys, flags)` — geographic latitude then
**east-positive** longitude in degrees, house-system byte, flags. Plain `swe.houses`
has no flags parameter and returns **tropical only**; `houses_ex`/`houses_ex2` "do
exactly the same calculations … the difference is the parameter `flags`, which can be
set to `FLG_SIDEREAL` if sidereal house positions are wanted"
([pyswisseph — house cusp calculation](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/house_cusp_calculation.rst),
[Swiss Ephemeris programmer docs](https://www.astro.com/swisseph/swephprg.htm);
worked Python example: [techshinobi — ascendant with pyswisseph](https://www.techshinobi.com/ascendant-using-python3-and-pyswisseph/)).

> ⚠️ **Default-ayanamsa gotcha (app-critical):** "Before calling `houses_ex()` …
> the sidereal mode can be set by calling `set_sid_mode()`. **If this is not done, the
> default sidereal mode, i.e. the Fagan/Bradley ayanamsha, will be used**"
> ([pyswisseph docs](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/house_cusp_calculation.rst)).
> Fagan/Bradley sits ~53′ above Lahiri ([sidereal-lahiri.md](sidereal-lahiri.md) §6) —
> nearly a degree, silently. Set Lahiri once at engine start-up.

Consistency facts verified with the engine (2026-01-01 example):

- `houses_ex(..., FLG_SIDEREAL)` ascendant **≡** `(tropical asc − ayanamsa) mod 360`
  to 0.0″ — the flag is exactly the §4 pipeline.
- Sidereal MC ≡ tropical MC − ayanamsa (0.0″).
- House cusps are computed on the **true equator/equinox of date**; pass `FLG_NONUT`
  for the mean equator, but the docs recommend true
  ([pyswisseph docs](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/house_cusp_calculation.rst)).

### 5.2 The `ascmc` array

Indices are fixed constants in `swephexp.h`
([aloistr/swisseph header](https://raw.githubusercontent.com/aloistr/swisseph/master/swephexp.h)):

| Index | Constant | Meaning | Example value (sidereal, Colombo 2026-01-01 06:00) |
|---|---|---|---|
| 0 | `SE_ASC` | **Ascendant (the lagna)** | 250.4009° (Dhanu) |
| 1 | `SE_MC` | Midheaven | 164.5348° (Kanya) |
| 2 | `SE_ARMC` | RAMC / sidereal time × 15 | 188.0440° |
| 3 | `SE_VERTEX` | Vertex | 139.5518° |
| 4 | `SE_EQUASC` | equatorial ascendant | 253.1661° |
| 5 | `SE_COASC1` | co-ascendant (W. Koch) | 255.8971° |
| 6 | `SE_COASC2` | co-ascendant (M. Munkasey) | 173.2513° |
| 7 | `SE_POLASC` | polar ascendant (M. Munkasey) | 75.8971° |

Only `ascmc[0]` (and 1–2 for MC/ARMC) matter for this app; the rest are Western
specialities.

### 5.3 House systems

House-system codes ([pyswisseph docs](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/house_cusp_calculation.rst)):
**`W` = whole sign** (the Sri Lankan norm — [rasi.md](rasi.md)), `P` = Placidus,
`A`/`E` = equal, `K` = Koch, `O` = Porphyry, `R` = Regiomontanus, `C` = Campanus, etc.
With `b'W'` the engine returns cusps at **exact multiples of 30° from 0° of the lagna's
sign** — verified output for the example: `[240, 270, 300, 330, 0, 30, …]`.

> Note the whole-sign subtlety: **cusp 1 is 0° of the lagna's sign, not the lagna
> degree itself** — the ascendant floats *inside* house 1 (here 10°24′ into it). The
> ascendant is unaffected by house-system choice; only the cusps change.

Related functions: `houses_ex2` additionally returns cusp/point speeds;
`houses_armc(armc, lat, eps, hsys)` computes houses from a given ARMC + obliquity
(needed only for exotica like composite charts); `swe.sidtime(jd)` gives GMST in hours
(`ARMC = sidtime×15` at Greenwich)
([pyswisseph docs](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/house_cusp_calculation.rst),
[sidereal time](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/sidereal_time.rst)).

---

## 6. Sri Lanka constants (app config)

| Constant | Value | Source |
|---|---|---|
| Time zone | **UTC+5:30, no DST** (`Asia/Colombo`) — with the §2.3 history for old births | [IANA tzdata](https://github.com/eggert/tz/blob/main/asia) |
| Colombo | **6.9271°N, 79.8612°E** (6.927079, 79.861244) | [geodatos](https://www.geodatos.net/en/coordinates/sri-lanka/colombo), [latitudelongitude.org](https://latitudelongitude.org/lk/colombo/) |
| Kandy | 7.2906°N, 80.6337°E → lagna **+34′** vs Colombo (same instant) | engine-computed |
| Galle | 6.0535°N, 80.2210°E → **+41′** | engine-computed |
| Jaffna | 9.6615°N, 80.0255°E → **−58′** | engine-computed |

Sensitivity: ±0.01° of longitude moves the lagna ~0.55′, ±0.01° of latitude ~0.24′
(engine-computed) — so "city-level" geocoding (two decimals) is ample; street-level
precision is astrologically meaningless. But *defaulting every Sri Lankan birth to
Colombo* costs up to ~1° (Jaffna), which matters within ~1° of a sign cusp — geocode
the actual town.

---

## 7. Related terms a partner might say

The three "signs" people conflate, plus the nakshatra:

| They say | Technical term | What it actually is | Changes every | KB note |
|---|---|---|---|---|
| "star sign" / "sun sign" | Sun's rasi (*sūrya rāśi*; as a reference point, **Surya Lagna**) | sign holding the **Sun** at birth | ~1 month | [rasi.md](rasi.md), [navagraha.md](navagraha.md) |
| "moon sign" | **janma rāśi** / Chandra rasi; as a reference point, **Chandra Lagna** | sign holding the **Moon** at birth | ~2¼ days | [rasi.md](rasi.md) |
| "rising sign" / "ascendant" | **lagna / udaya lagna** | sign on the **eastern horizon** at birth | **~2 hours** | this note |
| "birth star" | **janma nakshatra** | the Moon's **nakshatra** at birth | ~1 day | [nakshatra.md](nakshatra.md) |

- **Janma rasi is the Moon sign**, not the Sun sign: "Rashi … is the zodiac sign where
  the Moon was placed at the time of birth, also called Janma Rashi"
  ([Drik Panchang — moonsign calculator](https://www.drikpanchang.com/utilities/horoscope/hindu-moonsign-calculator.html);
  [Astroyogi — lagna vs rashi](https://www.astroyogi.com/blog/different-between-lagna-and-rashi.aspx)).
  A Westerner's "I'm a Leo" is a *tropical Sun* statement; the Jyotiṣa equivalents are
  sidereal, so all three signs usually differ from the Western one *and* from each other.
- **Chandra Lagna / Surya Lagna** are "treat the Moon/Sun as if it were the lagna and
  count houses from there" — standard secondary vantage points in Jyotiṣa
  ([Wikipedia — Lagna](https://en.wikipedia.org/wiki/Lagna)); several yogas are
  Moon-counted ([conjunctions-aspects-yogas.md](conjunctions-aspects-yogas.md) §8).
- **Which one is "your sign" in Sri Lanka?** Both moon-side and lagna-side are live:
  ritual/timing practice (nekath, porondam, dasha) keys off the **Moon's rasi and
  nakshatra** ([rasi.md](rasi.md) "Moon-sign primacy"; [porondam.md](porondam.md);
  [dasha-vimshottari.md](dasha-vimshottari.md)), while the everyday horoscope column is
  the **lagna palapala**, organised by ascendant
  ([litha.lk](https://litha.lk/lagnaPalapala/index.php)). Vedic sources rank the lagna
  the single most important if forced to choose one
  ([Astroyogi](https://www.astroyogi.com/blog/different-between-lagna-and-rashi.aspx),
  [Vedic Marga — rising vs moon sign](https://vedicmarga.com/rising-sign-vs-moon-sign/)).
  The app should compute and display **all three + janma nakshatra** and label them
  clearly — that single disambiguation is half the "mansplaining" value.

---

## 8. Sinhala terms

| Sinhala | Romanised | Meaning | Attestation |
|---|---|---|---|
| ලග්නය | lagnaya | the ascendant / rising sign; also "one's sign" colloquially | glossary in [sources-and-sinhala.md](sources-and-sinhala.md) §2.1; [litha.lk](https://litha.lk/lagnaPalapala/index.php) |
| මේෂ ලග්නය … මීන ලග්නය | Mesha lagnaya … Meena lagnaya | "Aries ascendant" … — sign + lagna compound | [litha.lk](https://litha.lk/lagnaPalapala/index.php) (all 12 forms on page); [rasi.md](rasi.md) |
| උදය ලග්නය | udaya lagnaya | "rising lagna" — the ascendant proper, vs Chandra/Surya lagna | Sanskrit *udaya lagna* ([Wikipedia — Lagna](https://en.wikipedia.org/wiki/Lagna)); Sinhala form used on SL panchanga sites |
| ලග්න පලාපල | lagna palapala | daily/weekly predictions per lagna ("අද දවසේ ලග්න පලාපල" — today's lagna results) | [litha.lk](https://litha.lk/lagnaPalapala/index.php) |
| ලග්න උදාව | lagna udāva | "lagna rising (times)" — the daily table of when each lagna rises | litha usage; the table itself: [Drik Panchang Colombo](https://www.drikpanchang.com/muhurat/lagna.html?geoname-id=1248991) |
| කේන්දරය / හඳහන | kendaraya / handahana | the birth chart / horoscope the lagna anchors | [sources-and-sinhala.md](sources-and-sinhala.md) §2.4 |
| ලග්නාධිපති | lagnādhipati | lagna lord — ruler of the ascendant sign | standard Sanskrit term; ⚠️ Sinhala-script attestation not independently verified in this pass |

---

## 9. Uncertainties & flags

1. **Historical clock offsets are the #1 practical risk.** The 1996-05-25 → 2006-04-15
   (+6:30/+6:00) and 1942–45 windows are documented in IANA tzdata with exact
   transition instants; a naive constant +5:30 flips lagnas (worked example §2.3).
   Also note LTTE-controlled areas reportedly kept +5:30 through 1996–2006
   ([tzdata comments](https://github.com/eggert/tz/blob/main/asia)) — a birth recorded
   in those areas in that window may already *be* +5:30. Unresolvable in software;
   surface a warning for 1996–2006 births instead of guessing.
2. **Coordinate spread for "Colombo".** 6.9271/79.8612 (city point,
   [geodatos](https://www.geodatos.net/en/coordinates/sri-lanka/colombo)) vs GeoNames'
   6.93548/79.84868 differ by ~1′ of arc → **< 1′ of lagna** — irrelevant. The
   *city-vs-city* spread (§6, up to ~1°) is the one that matters near cusps.
3. **Obliquity constant choice.** IAU 2006 (84381.406″) vs IAU 1980 (84381.448″) differ
   0.042″; true-vs-mean (nutation) differ up to ~9″. All far below sign-level effects;
   the engine handles ε internally and consistently — only hand-rolled implementations
   need to care.
4. **The atan2 180° trap** (§4 step 5) — the single most common ascendant bug in
   hand-rolled code. The validated arrangement is in the TL;DR; regression-test any
   reimplementation against `swe.houses` across a full day and multiple latitudes.
5. **Default sidereal mode = Fagan/Bradley** if `set_sid_mode` was never called
   (§5.1) — a silent ~53′ error. Set Lahiri at startup, and read the ayanamsa back as
   a self-check ([sidereal-lahiri.md](sidereal-lahiri.md)).
6. **House-system variance.** Whole-sign (`W`) is the Sri Lankan norm
   ([rasi.md](rasi.md)), but some practitioners use Sripati (`S`) or equal-house
   *bhava* variants for house *cusps*. The lagna itself is identical in all of them;
   only downstream house assignments would differ. App: whole-sign default; no need to
   expose alternatives at MVP.
7. **Rounding at cusps.** ~11–14 % of 15-min-uncertain births sit within the error bar
   of a sign boundary (§2.1). When the lagna falls within ~2° of a cusp, the app should
   say so ("your rising sign depends sensitively on your exact birth time") rather than
   asserting the sign — same policy as nakshatra-boundary flagging in
   [nakshatra.md](nakshatra.md).
8. **Sinhala attestations.** *lagnaya*, *lagna palapala*, and the sign+lagna compounds
   are directly attested on Sri Lankan sites; *udaya lagnaya* in Sinhala script and
   *lagnādhipati* in Sinhala script were not independently verified this pass (both are
   standard Sanskrit-derived usage) — flagged in §8 rather than asserted.

---

## Sources

- [Wikipedia — Lagna](https://en.wikipedia.org/wiki/Lagna) — definition, Udaya/Chandra/Surya lagna, ~2 h per sign, chart role
- [Wikipedia — Ascendant](https://en.wikipedia.org/wiki/Ascendant) — ascendant formula, obliquity constant, short/long ascension, polar pathologies
- [Wikipedia — Sidereal time](https://en.wikipedia.org/wiki/Sidereal_time) — sidereal day 23 h 56 m 4.1 s
- [Wikipedia — Axial tilt](https://en.wikipedia.org/wiki/Axial_tilt) — J2000 obliquity values, secular decrease
- [USNO FAQ — sidereal time / GAST](https://aa.usno.navy.mil/faq/GAST) — GMST formula, LST from longitude, accuracy bounds
- [IANA tz database — `asia` file](https://github.com/eggert/tz/blob/main/asia) — full `Asia/Colombo` offset history with transition instants
- [Wikipedia — Time in Sri Lanka](https://en.wikipedia.org/wiki/Time_in_Sri_Lanka) — current SLST, 2006-04-15 change
- [pyswisseph — house cusp calculation](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/house_cusp_calculation.rst) — `houses_ex`, `FLG_SIDEREAL`, house codes, Fagan/Bradley default gotcha
- [pyswisseph — sidereal time](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/sidereal_time.rst) — `sidtime`, ARMC
- [Swiss Ephemeris programmer docs (swephprg)](https://www.astro.com/swisseph/swephprg.htm) — houses function family
- [Swiss Ephemeris — `swephexp.h`](https://raw.githubusercontent.com/aloistr/swisseph/master/swephexp.h) — `SE_ASC…SE_POLASC` ascmc indices
- [techshinobi — ascendant with pyswisseph](https://www.techshinobi.com/ascendant-using-python3-and-pyswisseph/) — worked Python example
- [Drik Panchang — Udaya Lagna table, Colombo](https://www.drikpanchang.com/muhurat/lagna.html?geoname-id=1248991) — published lagna rise times (duration cross-check)
- [Drik Panchang — moonsign (janma rashi) calculator](https://www.drikpanchang.com/utilities/horoscope/hindu-moonsign-calculator.html) — janma rasi = Moon sign
- [Astroyogi — lagna vs rashi](https://www.astroyogi.com/blog/different-between-lagna-and-rashi.aspx) · [Vedic Marga — rising vs moon sign](https://vedicmarga.com/rising-sign-vs-moon-sign/) — the three-signs disambiguation
- **Sri Lanka:** [litha.lk — lagna palapala](https://litha.lk/lagnaPalapala/index.php) (Sinhala lagna terms, per-lagna columns) · [porondama.com — lagna calculator](https://porondama.com/lagna) · [geodatos — Colombo coordinates](https://www.geodatos.net/en/coordinates/sri-lanka/colombo) · [latitudelongitude.org — Colombo](https://latitudelongitude.org/lk/colombo/)
- **Engine for all computed values:** Swiss Ephemeris via `pyswisseph 2.10.03` (same pinned build as [sidereal-lahiri.md](sidereal-lahiri.md); ascendant formula validated to 0.0000″ against `swe.houses` over 24 h at 6.9°N and 51.5°N; rising durations cross-checked against Drik Panchang's Colombo table)

*Seed note — regenerate the engine-computed tables against the pinned pyswisseph version in CI before release.*

---

## Verification (independent check)

*Adversarial fact-check, 2026-07-04. Method: every "engine-computed" claim was independently
recomputed from scratch against the project's pinned engine (`pyswisseph 2.10.03`, the project
`.venv`), and every cited primary source was re-fetched and compared against the text — the goal
was to refute, not confirm. Result: **no corrections required**; all app-critical numeric and
structural claims reproduced. Two clarifying notes added below.*

### Confirmed by independent recomputation (pyswisseph 2.10.03)

- **Worked example 1** (2026-01-01 06:00 SLST Colombo): JD 2461041.520833; `swe.sidtime` 7.212184 h;
  LST 12.536264 h; RAMC 188°02′38.3″; tropical asc 274.622740°; sidereal asc `ascmc[0]` 250.400928°
  = Dhanu 10°24′03.3″; MC 164.5348; ARMC 188.0440 (matches manual RAMC to 1×10⁻¹⁰″). All exact.
- **Full `ascmc` table** (§5.2): all 8 values (vertex 139.5518, equasc 253.1661, coasc1 255.8971,
  coasc2 173.2513, polasc 75.8971) reproduced; index constants confirmed against `swephexp.h`
  lines 164–171 (`SE_ASC 0 … SE_POLASC 7`, with the exact W. Koch / M. Munkasey attributions).
- **Worked example 2** (2000-01-01): sidtime 7.165652 h, RAMC 187°20′45.5″, tropical asc
  273°58′44.3″, sidereal lagna 250°07′32.8″ = Dhanu 10°08′. Exact.
- **atan2 formula** (§4 step 5): swept at 1-minute steps over a full day at φ = 6.9° and 51.5°;
  max |formula − `swe.houses`| = **0.000000″** at both latitudes. The "wrong" arrangement
  `atan2(−cos θ, …)` was also reproduced: it returns exactly asc + 180° (the descendant).
- **Default-ayanamsa gotcha** (§5.1): fresh process, `houses_ex(…, FLG_SIDEREAL)` *without*
  `set_sid_mode` gave asc 249.5177° (Fagan/Bradley, ayanamsa 25.1035°) vs Lahiri 250.4009° —
  difference **52.99′ ≈ 53′** as claimed. Doc-quoted pyswisseph passage re-fetched and verbatim.
- **Clock trap** (§2.3 worked failure): 2000-06-15 06:00 Colombo → +5:30 assumption gives
  60°36′04″ (Mithuna, idx 2); correct +6:00 gives 53°36′17″ (Vrushabha, idx 1). Sign flip confirmed.
- **Lagna speed / birth-time error** (§2.1): full-day sweep at Colombo gives 13.7–17.3′ per clock
  minute, mean 15.0′; 15-min shift 3.44°–4.33°. Matches the table (and the 11–14 % cusp-risk
  arithmetic follows as shift/30°).
- **Rise-duration table** (§3): all 36 cells re-derived by bisecting sign-boundary crossings at
  0°, 6.9271°N, 51.5°N — **every cell matches to the minute**, and each column totals 23.9345 h
  (= one sidereal day, independently confirming the 23 h 56 m 4.1 s figure). Caution for future
  regeneration: a naive "crossings within one civil day" measurement double-counts one boundary
  (sidereal day < 24 h) and produces spurious +4-minute errors — this check initially "refuted"
  3 cells until the measurement itself was fixed. The doc was right.
- **Place sensitivity** (§2.2/§6): equator-vs-Colombo 2°45′54.5″; Kandy +34.0′, Galle +41.1′,
  Jaffna −57.9′; +1° east lon → +0.924°; ±0.01° lon → 0.554′, ±0.01° lat → 0.243′. All match.
- **Obliquity** (§4 step 4): engine mean ε at J2000 = 23.4392794° = 23°26′21.4″ (≡ 84381.406″/3600
  exactly); 2026-01-01 mean 23°26′09.2″, true 23°26′17.3″. All match.
- **Whole-sign cusps** (§5.3): `b'W'` returned `[240, 270, 300, 330, 0, 30, …]` exactly;
  cusp 1 = 0° of the lagna's sign, ascendant 10°24′ inside house 1, as stated.
- **Sunrise sanity check**: `rise_trans` gives 06:21:53 local; Sun 280.605° vs tropical asc
  279.706° — 0.90° gap, as stated.

### Confirmed against re-fetched primary sources

- **IANA `Asia/Colombo`** (tzdata `asia`, fetched from eggert/tz main): zone history matches the
  §2.3 table line-for-line — LMT 5:19:24 → 1880; MMT 5:19:32 → 1906 (comment: "Moratuwa Mean
  Time"); 5:30 → 1942 Jan 5; +0:30 save → 1942 Sep; +1:00 save → 1945 Oct 16 02:00; 5:30 →
  1996 May 25; 6:30 → 1996 Oct 26 00:30; 6:00 → 2006 Apr 15 00:30; 5:30 since. The LTTE
  note is also in the file (Tamil-controlled areas "kept their clocks … five and a half hours
  ahead of GMT" through 1996–2006).
- **USNO GAST FAQ**: GMST formula coefficients (6.697375, 0.065709824279, 1.0027379, 0.0000258 T²),
  the ~0.1 s accuracy statement, the 0.432 s max / 0.01512 s RMS error over 2000–2100, and
  LST = GMST + λ_east/15 all verbatim as cited.
- **pyswisseph house-cusp docs**: Fagan/Bradley-default quotation verbatim; house codes confirmed
  (`W` = Whole sign, `P` Placidus, `A`/`E` equal, `K` Koch, `O` Porphyry, `R` Regiomontanus,
  `C` Campanus, and `S` = **Sripati** — supporting §9.6); `houses` vs `houses_ex` flags
  quotation verbatim; true-equinox default + `FLG_NONUT` behaviour as stated in §5.1.
- **Wikipedia — Ascendant**: arctan form `arctan(−cos θ / (sin θ cos ε + tan φ sin ε))` with
  quadrant rules, ε(J2000) = 23.4392911° (the IAU-1980 value the doc attributes correctly), and
  the circumpolar/discontinuity behaviour near |φ| ≳ 66.5° — all as cited.
- **Drik Panchang Colombo Udaya-Lagna table** (live fetch, 2026-07-04 — the very date cited):
  Mithuna 04:45–06:55, Karka 06:55–09:01, Tula 12:55–14:57 (2 h 10 m / 2 h 06 m / 2 h 02 m),
  and the "Zodiac Sign rising at the Eastern horizon" definition — exactly as quoted in §1/§3.

### Notes (clarifications, not corrections)

1. **`swe.sidtime` returns *apparent* sidereal time (GAST), not GMST.** The −0.33 s gap in §4
   step 2 between the USNO GMST formula and `swe.sidtime` is essentially the **equation of the
   equinoxes** (Δψ·cos ε ≈ +5.4″ ≈ +0.33 s on 2026-01-01), not error in the USNO formula.
   This is the *correct* quantity for the ascendant (which lives on the true equinox of date),
   and the doc's advice — use `swe.sidtime`/ARMC, formula for intuition only — stands unchanged.
2. **The doc's ayanamsa figures are the with-nutation (true) values**, as §4 step 6 itself flags:
   24.221812° (2026 example) and 23°51′11.5″ (2000 example) differ from plain
   `swe.get_ayanamsa_ut()` (mean) by ~5″ and ~14″ respectively. Each is exactly self-consistent
   with the engine's direct sidereal ascendant (verified: tropical asc − sidereal asc reproduces
   24.221812° to the last digit), so the worked chains are correct as printed. Apps following
   §5.1 (let `houses_ex` do the subtraction) never touch this subtlety.

**Verdict: all app-critical numbers, formulas, constants, engine-call signatures, array indices,
house-system codes, and the tz history check out. Corrections: none.**
