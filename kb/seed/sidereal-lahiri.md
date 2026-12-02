# Sidereal zodiac & Lahiri ayanamsa

Seed note for **Star Math Mansplained**. This is the numeric foundation of the
app's engine: every planetary longitude the app reports is a **sidereal (nirayana)**
longitude obtained by subtracting the **Lahiri (Chitrapaksha) ayanamsa** from a
tropical (sayana) longitude. Get this wrong by an arcminute and conjunction-rarity
rankings shift. All the "app-critical" numbers below were **computed directly with
the same engine the app uses** — Swiss Ephemeris via `pyswisseph 2.10.03` — and
cross-checked against published references.

---

## TL;DR — app-critical numbers

| Fact | Value | Note |
|---|---|---|
| Swiss Ephemeris constant | `SE_SIDM_LAHIRI = 1` | integer id; pyswisseph exposes it as `swe.SIDM_LAHIRI` |
| Lahiri ayanamsa at **J2000.0** (JD 2451545.0 TT), **with nutation** | **23.853222°** = 23°51′11.6″ | the "official"/most-cited value |
| Lahiri ayanamsa at J2000.0, **without nutation** (mean) | 23.857092° = 23°51′25.5″ | ~13.9″ higher; matters at arcsec level |
| Annual rate (general precession) | **≈ 50.29″/yr** (~50.3″) | ≈ 1° per **71.6 years** |
| Zero-ayanamsa epoch (tropical = sidereal) | **≈ 285 CE** (vernal equinox) | app: ayanamsa ≈ 0° in early 285 CE |
| Official calibration point | **23°15′00″ at 1956-03-21 00:00 ET** | Indian Calendar Reform Committee decree |
| SE internal anchor (t0, ayan_t0) | **JD 2435553.5 (1956-03-21), 23.25°** | reproduces the 23°15′00″ decree with nutation |
| Value **now** (2026-01-01, with nut) | **24.2219° = 24°13′18.7″** | NOT 24°07′ (that is the KP value — see conflicts) |
| Conversion | `sidereal = (tropical − ayanamsa) mod 360` | subtract, wrap into [0, 360) |

**Do not hand-code the ayanamsa from a table.** Call Swiss Ephemeris
(`swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)` then read it back) so the value is
date-exact and nutation-consistent with the planet positions. Tables below are for
validation only.

---

## 1. What is an ayanamsa (precession offset)?

An **ayanamsa** (Sanskrit *ayanāṃśa*, from *ayana* "movement/solstice" + *aṃśa*
"portion") is the angular gap between the **tropical zodiac** (measured from the
vernal equinox / 0° Aries of the season) and the **sidereal zodiac** (measured from
a fixed point among the stars). That gap exists because Earth's axis **precesses** —
the vernal equinox slides westward against the stars at roughly 50.3 arcseconds per
year, completing a full circle in ~25,800 years ([Wikipedia: Ayanāṃśa](https://en.wikipedia.org/wiki/Ayan%C4%81%E1%B9%83%C5%9Ba),
[Grokipedia](https://grokipedia.com/page/Ayan%C4%81%E1%B9%83%C5%9Ba)).

- **Tropical / sāyana longitude** — 0° Aries locked to the March equinox. Drifts
  against the stars. Used by Western astrology and by astronomy's ecliptic-of-date.
- **Sidereal / nirāyana longitude** — 0° Aries locked to a fixed stellar reference.
  Used by Jyotiṣa (Vedic) and by **Sri Lankan nekath**.

The ayanamsa is simply the running total of that precession since the epoch when the
two zeros coincided:

```
sidereal_longitude = (tropical_longitude − ayanamsa) mod 360
```

([Vedika dev guide](https://vedika.io/blog/ayanamsa-explained-lahiri-raman-kp),
[Astrosage ayanamsa calculator](https://www.astrosage.com/astrology/ayanamsa-calculator.asp)).
Because different schools pick different fixed reference points, there are **many**
ayanamsas (Lahiri, Raman, Krishnamurti/KP, Fagan-Bradley, …); the app standardises
on **Lahiri**.

---

## 2. Lahiri (Chitrapaksha) — the definition

The **Lahiri ayanamsa**, officially **Chitrapaksha ayanamsa**, is named after
**Nirmal Chandra Lahiri (1906–1980)**, secretary of India's **Calendar Reform
Committee** (formed 1952 under physicist Meghnad Saha). The committee adopted it in
**1955–1956** as the official standard of the Indian government, and it is published
in the *Indian Astronomical Ephemeris* by the Positional Astronomy Centre, Kolkata
([Wikipedia](https://en.wikipedia.org/wiki/Ayan%C4%81%E1%B9%83%C5%9Ba),
[R-Astro](https://r-astro.com/blog/lahiri-ayanamsa),
[Learn Astrology / Kerykeion](https://kerykeion.net/content/learn-astrology/branches-ayanamsas)).

**Reference star.** Lahiri fixes the bright star **Spica** — Sinhala/Sanskrit
**Chitrā (චිත්‍රා)**, α Virginis — at **180°00′ sidereal longitude (0° Libra)**.
That is the origin of the name *Chitrā-pakṣa*, "the Chitrā side/faction"
([Wikipedia](https://en.wikipedia.org/wiki/Ayan%C4%81%E1%B9%83%C5%9Ba),
[APA Software](https://www.apa-software.com/True%20Chitrapaksha%20Lahiri%20Ayanamsha.html)).

**Official calibration.** The ayanamsa was **decreed to be 23°15′00″ on
21 March 1956, 00:00 ET**, and later (1985) restated as **23°15′00.658″** as a true
value including nutation relative to the true equinox-of-date
([Skyscript/Ron Scott summary](https://rscott51.substack.com/p/the-lahiri-ayanamsha-and-the-sidereal),
[Jagannatha Hora](https://jagannathhora.com/lahiri-ayanamsa-value/)).

> **Important nuance (see §6):** the *official* Lahiri formula does **not** actually
> keep Spica exactly at 180° forever. It ignores Spica's proper motion and small
> ecliptic-plane changes, so the "true" Spica-at-180° ayanamsa (**True Chitra**)
> drifts ~1′ away from official Lahiri ([Dieter Koch, quoted in Ron Scott](https://rscott51.substack.com/p/the-lahiri-ayanamsha-and-the-sidereal)).

---

## 3. Key reference values (authoritative, computed)

Computed with **`pyswisseph 2.10.03`** (Swiss Ephemeris built-in precession — no
ephemeris data files required), `swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)`,
sampled at **Jan 1, 12:00 UT** each year unless noted. Two columns because the
default value **includes nutation**; the "mean" column excludes it (`FLG_NONUT`).

| Date | Lahiri **with nutation** (default) | Lahiri **mean** (no nutation) |
|---|---|---|
| 285-01-01 | 359°59′25.8″ (≈ 0°; crosses 0 in early 285 CE) | — |
| 1900-01-01 | 22.465416° = 22°27′55.5″ | 22°27′38.0″ |
| 1950-01-01 | 23.157843° = 23°09′28.2″ | — |
| **1956-03-21 00:00** (CRC epoch) | **23°15′00.8″** ✓ matches decree | 23°14′44.0″ |
| **2000-01-01 12:00 (J2000.0)** | **23.853222° = 23°51′11.6″** | 23.857092° = 23°51′25.5″ |
| 2010-01-01 | 24.001398° = 24°00′05.0″ | — |
| 2020-01-01 | 24.131894° = 24°07′54.8″ | — |
| 2025-01-01 | 24.206436° = 24°12′23.2″ | — |
| **2026-01-01** | **24.221857° = 24°13′18.7″** | 24°13′13.2″ |
| 2030-01-01 | 24.281074° = 24°16′51.9″ | — |
| 2050-01-01 | 24.559844° = 24°33′35.4″ | — |

The J2000 "with nutation" value **23.853222°** exactly reproduces the standardised
published Lahiri J2000 value ([Jagannatha Hora](https://jagannathhora.com/lahiri-ayanamsa-value/)
lists 2000 ≈ 23°51′11″), and the 1956-03-21 value reproduces the **23°15′00″**
government decree — confirming the engine matches the official definition.

**Historical published decade table** (Jagannatha Hora, for cross-check;
note it reads a bit low vs Swiss Ephemeris in later decades — see §8)
([source](https://jagannathhora.com/historical-lahiri-ayanamsa-values-tables/)):

| Year | Published (Jan 1) |
|---|---|
| 1900 | 22°27′36″ |
| 1950 | 23°09′27″ |
| 2000 | 23°51′11″ |
| 2020 | 24°06′21″ |

---

## 4. The zero-ayanamsa epoch (≈ 285 CE)

By construction the Lahiri ayanamsa was **0°** — tropical and sidereal zodiacs
coincided — at the **vernal equinox of ≈ 285 CE**
([multiple sources](https://en.wikipedia.org/wiki/Ayan%C4%81%E1%B9%83%C5%9Ba);
[Casa Acharya / Orissa J. Physics comparative study](https://casa-acharya.com/Orissa%20Journal%20of%20Physics/OJP_PDF_Files/31_2_4_FP.pdf)).
The app's own engine agrees: at 285-01-01 the Lahiri ayanamsa is 359°59′26″
(i.e. −0°00′34″), so it crosses exactly 0° a few months into 285 CE. Before that
year the ayanamsa is negative (tropical ahead of sidereal); after it, positive and
growing.

The naïve linear model sometimes quoted is:

```
ayanamsa(year) ≈ (year − 285) × 50⅓″ / 3600   degrees
```

with the historical precession constant **"50 1/3 seconds/year" (50.33″)**
([search summaries](https://grokipedia.com/page/Ayan%C4%81%E1%B9%83%C5%9Ba)).
This is a **first-order approximation only** — the real rate is not constant (see
§5) — so use it for intuition, not for the app's math.

---

## 5. Annual rate & the conversion formula

**Rate.** The ayanamsa grows at the rate of general precession in longitude,
**≈ 50.29″/year** near the present epoch (IAU 2006/2000 general precession
≈ 50.2877″/yr; Lahiri's historical constant is 50.33″/yr). That is **~1° per
71.6 years**, or ~3–4″ per month, ~0.14″ per day
([Jagannatha Hora](https://jagannathhora.com/lahiri-ayanamsa-value/),
[Vedika](https://vedika.io/blog/ayanamsa-explained-lahiri-raman-kp)). The rate is
**not exactly constant** — precession accelerates slightly and nutation adds a
±9″ wobble on an 18.6-year cycle — which is why you should read the value from
Swiss Ephemeris at the exact instant rather than interpolate.

**Conversion (what the app does).** For any body:

```
tropical_lon  = swe.calc_ut(jd, body, SEFLG_SWIEPH)[0][0]      # sāyana
ayanamsa      = swe.get_ayanamsa_ex_ut(jd, 0)[1]               # Lahiri, with nut
sidereal_lon  = (tropical_lon − ayanamsa) % 360                # nirāyana
```

Equivalently, and preferably, let Swiss Ephemeris do it in one call by passing the
**`SEFLG_SIDEREAL`** flag to `calc_ut` after setting the sidereal mode — this keeps
nutation handling internally consistent between the planet and the ayanamsa
([swisseph-wasm example](https://github.com/prolaxu/swisseph-wasm),
[pyswisseph manual](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/sidereal_mode.rst)).
Always wrap into `[0, 360)`; add 360 if the subtraction goes negative
([Vedika](https://vedika.io/blog/ayanamsa-explained-lahiri-raman-kp)).

---

## 6. Official Lahiri vs. True Chitra (and vs KP / Raman)

Dieter Koch (Swiss Ephemeris author) notes the official Lahiri does **not** perfectly
realise "Spica at 0° Libra": the traditional formula ignores the star's proper motion
and small ecliptic-orientation changes, so a **True Chitra** ayanamsa
(`SE_SIDM_TRUE_CITRA`), which pins Spica at *exactly* 180°, diverges from it
([quoted in Ron Scott](https://rscott51.substack.com/p/the-lahiri-ayanamsha-and-the-sidereal)).
Measured with the app's engine:

| Year | Lahiri (mean) | True Chitra | **Lahiri − True Chitra** |
|---|---|---|---|
| 1900 | 22°27′38.0″ | 22°26′41.4″ | **+56.6″** |
| 2000 | 23°51′25.5″ | 23°50′24.1″ | **+61.5″** |
| 2026 | 24°13′13.2″ | 24°12′10.7″ | **+62.5″** |
| 2050 | 24°33′20.3″ | 24°32′16.7″ | **+63.5″** |

So **official Lahiri runs ~1 arcminute (57–64″) ahead of True Chitra and the gap
widens ~0.05″/yr.** For a rarity-ranking app this is material: picking `SIDM_LAHIRI`
vs `SIDM_TRUE_CITRA` shifts every longitude by ~1′. **Lahiri (id 1) is the correct,
mainstream choice** — True Chitra is a reformer's variant, not what almanacs use.

Neighbouring ayanamsas at **2026-01-01** (engine-computed), so you can sanity-check
you're on the right one:

| Ayanamsa | `SIDM` id | 2026-01-01 value | Δ from Lahiri |
|---|---|---|---|
| Fagan/Bradley (Western sidereal) | 0 | 25°06′12.7″ | +0°53′ |
| **Lahiri / Chitrapaksha** | **1** | **24°13′13.2″** | — |
| Raman | 3 | 22°46′26.5″ | −1°27′ |
| Krishnamurti (KP) | 5 | 24°07′24.5″ | **−5′49″ (≈0.097°)** |
| True Chitra | 27 | 24°12′10.7″ | −1′02″ |

The **KP** value (24°07′) is only ~6′ below Lahiri and is a frequent source of
confusion — several web tables that claim "Lahiri 2026 ≈ 24°07′" are actually
quoting KP-like numbers (matches [Vedika's "Lahiri vs KP ≈ 6′"](https://vedika.io/blog/ayanamsa-explained-lahiri-raman-kp)).
KP is built on Lahiri with Newcomb-precession fine-tuning
([RoxyAPI](https://roxyapi.com/blogs/ayanamsa-lahiri-raman-kp-developers)).

---

## 7. Swiss Ephemeris implementation

**Constant.** `SE_SIDM_LAHIRI = 1` in `swephexp.h`
([aloistr/swisseph header](https://raw.githubusercontent.com/aloistr/swisseph/master/swephexp.h)).
Verified live: `swe.SIDM_LAHIRI == 1`.

Relevant sidereal-mode ids (verified with pyswisseph):

| Name (C `SE_SIDM_*` / Python `SIDM_*`) | id |
|---|---|
| `FAGAN_BRADLEY` | 0 |
| **`LAHIRI`** | **1** |
| `RAMAN` | 3 |
| `KRISHNAMURTI` | 5 |
| `TRUE_CITRA` | 27 |
| `TRUE_REVATI` | 28 |
| `LAHIRI_1940` | 43 |
| `LAHIRI_VP285` | 44 |
| `LAHIRI_ICRC` | 46 |
| `USER` | 255 |

**Internal model.** Swiss Ephemeris anchors Lahiri at **t0 = JD 2435553.5
(1956-03-21 00:00), ayan_t0 = 23.25° (23°15′)** and propagates by its precession
model. (Historically the Lahiri precession/nutation basis has been described as
Lieske 1976 / Wahr 1980; exact internal model is SE-version-dependent —
[Ron Scott](https://rscott51.substack.com/p/the-lahiri-ayanamsha-and-the-sidereal).)
The engine reproduces both the **23°15′00.8″ @ 1956-03-21** decree and the
**23°51′11.6″ @ J2000** standard, so the anchor is confirmed.

**Functions** ([swephprg](https://www.astro.com/swisseph/swephprg.htm)):

```c
void   swe_set_sid_mode(int32 sid_mode, double t0, double ayan_t0);  // t0/ayan_t0 = 0 for built-ins
double swe_get_ayanamsa_ut(double tjd_ut);                 // old: MEAN (no nutation)
int32  swe_get_ayanamsa_ex_ut(double tjd_ut, int32 iflag, double *daya, char *serr); // preferred
```

**Nutation gotcha (app-critical):**
- Old `swe_get_ayanamsa_ut` / `swe_get_ayanamsa` return the **mean** ayanamsa
  (no nutation) → **23°51′25.5″** at J2000.
- New `swe_get_ayanamsa_ex_ut(jd, iflag, …)` with default flags returns the value
  **including nutation** → **23°51′11.6″** at J2000; pass **`SEFLG_NONUT`**
  (`FLG_NONUT`) to get the mean value ([pyswisseph manual](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/sidereal_mode.rst)).
- The ~14″ difference is nutation. Whichever you choose, be consistent with how the
  planet longitudes are computed (using `SEFLG_SIDEREAL` on `calc_ut` avoids the
  mismatch entirely). For conjunction-rarity work, prefer the true (with-nutation)
  path so ayanamsa and positions share the same equinox-of-date.

---

## 8. pyswisseph & swisseph-wasm usage

**pyswisseph** (Python, what the backend likely uses):

```python
import swisseph as swe
jd = swe.julday(2026, 1, 1, 12.0)               # UT
swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)         # Lahiri; t0=0, ayan_t0=0 → built-in
ayan = swe.get_ayanamsa_ex_ut(jd, 0)[1]         # 24.221857° (with nutation)
# one-shot sidereal position:
lon = swe.calc_ut(jd, swe.SUN, swe.FLG_SWIEPH | swe.FLG_SIDEREAL)[0][0]
```

pyswisseph drops the `SE_`/`SEFLG_` prefixes: use `swe.SIDM_LAHIRI`, `swe.FLG_SIDEREAL`,
`swe.FLG_NONUT` ([manual](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/sidereal_mode.rst),
[techshinobi](https://www.techshinobi.com/ascendant-using-python3-and-pyswisseph/)).

**swisseph-wasm** (JavaScript/browser, keeps the `SE_`/`SEFLG_` prefixes)
([prolaxu/swisseph-wasm](https://github.com/prolaxu/swisseph-wasm)):

```javascript
swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
const sidereal = swe.calc_ut(jd, swe.SE_SUN, swe.SEFLG_SWIEPH | swe.SEFLG_SIDEREAL);
```

The Node `swisseph` npm package exposes `swe_get_ayanamsa_ut` / `swe_set_sid_mode`
and the `SE_SIDM_LAHIRI` constant likewise.

---

## 9. Which ayanamsa do Sri Lankan litha / nekath use?

**Sri Lankan traditional astrology (Sinhala Jyotiṣa) is sidereal/nirāyana and uses
the Lahiri ayanamsa as the mainstream standard**, same base as pan-Indian Jyotiṣa
([Astrovalue Sri Lanka nirayana positions](https://www.astrovalue.com/planetary-positions/sri-lanka),
[LankaWisdom](https://lankawisdom.com/astrology.html)). Sri Lankan practice is Vedic
sidereal astrology with distinct **local vocabulary and ritual** — the annual
**Epa Panchanga Litha / Apa Panchanga Litha** almanac (the national ephemeris
tradition, begun by **Don Philip De Silva Apa, 1857**) supplies daily planetary
positions, **nekath** (nakṣatra) timings, tithi, rāhu-kālaya, and auspicious hours
that millions rely on ([Makeen Books](https://makeenbooks.com/app/book/Epa-Panchanga-Litha-2017-2018-9789554943629/8692240),
[Lakpura](https://lakpura.com/pages/palapala-litha),
[Kendra.lk porondam](https://kendra.lk/horoscopes-matching/)).

**Distinctly Sri-Lankan vs pan-Indian:**
- Same **sidereal zodiac + Lahiri ayanamsa** underlie the math.
- Local terms: **nekath (නැකත්)** = auspicious times / nakṣatra; **litha (ලිත)** =
  almanac; **porondam** = compatibility (the Sinhala/Tamil New Year *avurudu nakath*
  are computed from these sidereal positions)
  ([Athula Dassana temple avurudu nakath](https://athuladassanatemple.org/sinhala-and-tamil-new-year-auspicious-times-avurudu-nakath-litha-2025/)).
- **Nekath** are grouped Manuṣya / Rākṣa / Deva and Ādi / Madhya / Antya for matching
  ([Kendra.lk](https://kendra.lk/horoscopes-matching/)).

> ⚠️ **Flag for the app:** the Sri Lankan almanacs do **not** publish their internal
> ayanamsa to arcsecond precision, and a minority of practitioners (especially those
> doing **KP / Krishnamurti Paddhati** work) use the **KP ayanamsa** (`SIDM_KRISHNAMURTI`,
> ~6′ below Lahiri). **Default the app to Lahiri (`SIDM_LAHIRI = 1`)** as the Sri
> Lankan mainstream, but consider exposing KP as an option for KP users. I found no
> evidence of a unique "Sri Lankan ayanamsa" variant distinct from Lahiri.

---

## 10. Uncertainties & source conflicts (flagged)

1. **"2026 Lahiri ≈ 24°07′" claims are wrong / are KP.** Jagannatha Hora's own
   dated table lists 2026-01-01 as 24°07′47″, but that is ~6′ below the
   Swiss-Ephemeris Lahiri value (24°13′) and essentially equals the **KP** value
   (24°07′24″). Their decade table also drifts low vs Swiss Ephemeris after ~2000
   (2020: table 24°06′ vs engine 24°08′). **Trust the engine, not the web tables.**
   ([Jagannatha Hora](https://jagannathhora.com/lahiri-ayanamsa-value/)).
2. **J2000 value: 23.84° vs 23.853°.** Wikipedia infers 23.84° from Spica's 2000
   longitude (203.84° − 180°); the standardised/engine value is **23.853222°**
   (with nutation). The ~0.013° gap is the official-Lahiri-vs-true-Spica offset of §6,
   plus nutation. Use **23.853222°** ([Wikipedia](https://en.wikipedia.org/wiki/Ayan%C4%81%E1%B9%83%C5%9Ba)).
3. **With- vs without-nutation** differ by ~14″ at J2000. Old and new Swiss Ephemeris
   getter functions default differently (§7). Pick one convention app-wide.
4. **Precession rate 50.29″ vs 50.33″/yr.** 50.33″ ("50⅓") is the historical Lahiri
   constant; ~50.29″ is modern IAU general precession; neither is exactly constant.
   For the app, never use a fixed rate — read the date-exact value from the engine.
5. **SE internal model version-dependence.** The exact precession/nutation theory
   behind `SIDM_LAHIRI` has shifted across Swiss Ephemeris releases (Lieske/Wahr in
   older docs). Sub-arcsecond differences between engine versions are possible; pin
   the pyswisseph/swisseph-wasm version for reproducible rarity scores.
6. **Sri Lankan almanac ayanamsa not published to arcsec.** Confirmed Lahiri-family
   in practice, but no primary Sri-Lankan government document giving an exact
   arcsecond ayanamsa was located; treat "Sri Lanka = Lahiri" as well-supported but
   not certified to the arcsecond.

---

## Sources

- [Swiss Ephemeris — `swephexp.h` (SE_SIDM_* constants)](https://raw.githubusercontent.com/aloistr/swisseph/master/swephexp.h)
- [Swiss Ephemeris programming manual (swephprg — sidereal functions)](https://www.astro.com/swisseph/swephprg.htm)
- [Swiss Ephemeris general documentation (swisseph.htm)](https://www.astro.com/swisseph/swisseph.htm)
- [pyswisseph — sidereal_mode.rst](https://github.com/astrorigin/pyswisseph/blob/master/docs/programmers_manual/sidereal_mode.rst)
- [swisseph-wasm (prolaxu)](https://github.com/prolaxu/swisseph-wasm)
- [Wikipedia — Ayanāṃśa](https://en.wikipedia.org/wiki/Ayan%C4%81%E1%B9%83%C5%9Ba)
- [Grokipedia — Ayanāṃśa](https://grokipedia.com/page/Ayan%C4%81%E1%B9%83%C5%9Ba)
- [Jagannatha Hora — Lahiri ayanamsa value / verification](https://jagannathhora.com/lahiri-ayanamsa-value/)
- [Jagannatha Hora — historical Lahiri tables 1900–2050](https://jagannathhora.com/historical-lahiri-ayanamsa-values-tables/)
- [Ron Scott — "The Lahiri ayanamsha and the Sidereal Zodiac" (quotes Dieter Koch)](https://rscott51.substack.com/p/the-lahiri-ayanamsha-and-the-sidereal)
- [Vedika — Ayanamsa Explained: Lahiri vs Raman vs KP (developer)](https://vedika.io/blog/ayanamsa-explained-lahiri-raman-kp)
- [RoxyAPI — Ayanamsa for Developers: Lahiri vs Raman vs KP](https://roxyapi.com/blogs/ayanamsa-lahiri-raman-kp-developers)
- [Kerykeion — Ayanamsas](https://kerykeion.net/content/learn-astrology/branches-ayanamsas)
- [APA Software — True Chitrapaksha vs Lahiri](https://www.apa-software.com/True%20Chitrapaksha%20Lahiri%20Ayanamsha.html)
- [Astrosage — Ayanamsa calculator](https://www.astrosage.com/astrology/ayanamsa-calculator.asp)
- **Sri Lanka:** [Astrovalue Sri Lanka nirayana positions](https://www.astrovalue.com/planetary-positions/sri-lanka) · [LankaWisdom astrology](https://lankawisdom.com/astrology.html) · [Kendra.lk porondam/nekath](https://kendra.lk/horoscopes-matching/) · [Epa Panchanga Litha (Makeen Books)](https://makeenbooks.com/app/book/Epa-Panchanga-Litha-2017-2018-9789554943629/8692240) · [Lakpura — Palapala Litha](https://lakpura.com/pages/palapala-litha) · [Athula Dassana — avurudu nekath litha](https://athuladassanatemple.org/sinhala-and-tamil-new-year-auspicious-times-avurudu-nakath-litha-2025/)
- **Engine used for all computed values:** Swiss Ephemeris via `pyswisseph 2.10.03` (built-in precession, no data files)

*Seed note — verify computed values against the pinned engine version in CI before release.*

---

## Verification (independent check)

Adversarial re-check on **2026-07-04**. Method: installed `pyswisseph 2.10.03`
(the exact pinned engine version) in a clean venv and recomputed every app-critical
value from scratch, plus cross-checked historical facts against authoritative sources.
**Attempted to refute — could not. Every numeric claim reproduced to the arcsecond.**

**Engine re-computation (all MATCH the note exactly):**

| Claim in note | Engine (pyswisseph 2.10.03) | Verdict |
|---|---|---|
| J2000 with nut = 23.853222° = 23°51′11.6″ | 23.853222° / 23°51′11.6″ | ✓ exact |
| J2000 mean = 23.857092° = 23°51′25.5″ | 23.857092° / 23°51′25.5″ | ✓ exact |
| 1956-03-21 00:00 with nut = 23°15′00.8″ | 23°15′00.8″ | ✓ exact (reproduces CRC decree) |
| 1956-03-21 00:00 mean = 23°14′44.0″ | 23°14′44.0″ | ✓ exact |
| 1900/1950/2010/2020/2025/2030/2050 rows | all match to 0.1″ | ✓ exact |
| 2026-01-01 with nut = 24.221857° = 24°13′18.7″ | 24.221857° / 24°13′18.7″ | ✓ exact |
| 285-01-01 = 359°59′25.8″ (crosses 0 in 285 CE) | 359°59′25.8″ | ✓ exact |
| §6 neighbours @2026 (F/B 25°06′12.7″, KP 24°07′24.5″, Raman 22°46′26.5″, TrueCitra 24°12′10.7″) | all match (no-nut basis) | ✓ exact |
| §6 Lahiri−TrueChitra deltas (+56.6/+61.5/+62.5/+63.5″) | +56.6/+61.5/+62.5/+63.5″ | ✓ exact |
| SIDM ids: Lahiri 1, F/B 0, Raman 3, KP 5, TrueCitra 27, TrueRevati 28, Lahiri_1940 43, VP285 44, ICRC 46 | all match | ✓ exact |

**Cross-checks against external sources (independent of the engine):**
- J2000 = **23.853222°** is the ICRC-standardised constant (SE_SIDM_USER anchor
  `255, 2451545.0, 23.853222`), confirmed by multiple sources — not just an
  engine artefact.
- **N.C. Lahiri (1906–1980)**, secretary of the **Calendar Reform Committee**
  (appointed 1952, chaired by Meghnad Saha; recommended 1955, govt-adopted) — confirmed.
- **Spica / Chitrā (α Vir) fixed at 180° sidereal = 0° Libra** — confirmed as the
  defining feature of Chitrapaksha Lahiri.
- **Rate ≈ 50.29″/yr ⇒ 1° per 71.6 yr**: 3600 ÷ 50.29 = 71.58 yr ✓; IAU 2006 general
  precession ≈ 50.2877″/yr ✓.
- **Zero epoch ≈ 285 CE** — confirmed by engine (crosses 0° in early 285) and literature.

**Only observations (not errors):** the §6 neighbour table and the §3/§6 True-Chitra
comparison are computed on the **mean (no-nutation)** basis (Lahiri shown there as
24°13′13.2″), whereas the TL;DR "value now" uses the **with-nutation** figure
(24°13′18.7″). Both are correct and the note documents the ~14″ nutation split
explicitly; the mean basis is the right choice for comparing ayanamsas head-to-head.
No correction needed.

**Result: 0 corrections. All app-critical numeric, sequence, rulership, and
constant-id claims independently confirmed against the pinned engine and authoritative
sources.** Confidence: high.

*Verifier note: engine re-run used `swe.get_ayanamsa_ex_ut` with default flags
(with-nut) and `FLG_NONUT` (mean); dates sampled Jan 1 12:00 UT except the
1956-03-21 00:00 CRC epoch, matching the note's stated sampling convention.*
