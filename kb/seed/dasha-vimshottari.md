# Vimshottari dasha system

The **Vimshottari daśā** (Sanskrit *viṃśottarī* = "one hundred and twenty") is the primary planetary-period system used to time events in sidereal Vedic astrology and, dominantly, in Sri Lankan Sinhala astrology (*nekath śāstra / ජ්‍යොතිෂ*). It partitions a nominal maximum human lifespan of **120 years** into nine consecutive planetary "great periods" (*mahādaśā*), whose order and starting point are fixed entirely by the **Moon's nakshatra at birth**. It is described in the *Brihat Parashara Hora Shastra* (BPHS) and is stated there to be the most suitable daśā for the Kali Yuga ([Wikipedia — Dasha](https://en.wikipedia.org/wiki/Dasha_(astrology)), [Prokerala](https://www.prokerala.com/astrology/vimshottari-dasha.php)).

This is the system Star Math Mansplained must implement for its timing/rarity math. **The two app-critical invariants are (1) the nine year-lengths and (2) their fixed sequence — both are exact integers and must never be approximated.**

> **Sidereal dependency (read first).** The starting mahadasha is set by the nakshatra the Moon occupies in the **sidereal** zodiac. Star Math Mansplained computes sidereal positions with the **Lahiri (Chitrapaksha) ayanamsa**, so the ayanamsa value directly determines which nakshatra (and therefore which starting lord and balance) the chart gets. A wrong ayanamsa near a nakshatra boundary flips the entire dasha sequence. Sri Lankan almanac (*ලිත / litha*) practice is also sidereal-Lahiri, so this is consistent with local tradition ([Clickastro — Sri Lanka Astrology](https://www.clickastro.com/blog/sri-lanka-astrology/)).

---

## 1. The nine lords, exact year-lengths, and fixed sequence

The nine grahas each rule for a **fixed, exact number of years**. These are the app's foundational constants. They **sum to exactly 120** ([Wikipedia](https://en.wikipedia.org/wiki/Dasha_(astrology)), [ShreeKundli](https://www.shreekundli.com/vedic-astrology/dasha/vimshottari-dasha), [Prokerala](https://www.prokerala.com/astrology/vimshottari-dasha.php)).

| # | Lord (Skt) | Sinhala (nekath tradition) | English | **Years** |
|---|-----------|----------------------------|---------|-----------|
| 1 | Ketu (केतु) | කේතු (*Kēthu*) | South Node | **7** |
| 2 | Shukra (शुक्र) | සිකුරු (*Sikuru*) | Venus | **20** |
| 3 | Surya (सूर्य) | ඉරු / රවි (*Iru / Ravi*) | Sun | **6** |
| 4 | Chandra (चन्द्र) | සඳු (*Sandu*) | Moon | **10** |
| 5 | Mangala (मंगल) | කුජ / අඟහරු (*Kuja / Angaharu*) | Mars | **7** |
| 6 | Rahu (राहु) | රාහු (*Rāhu*) | North Node | **18** |
| 7 | Guru (गुरु) | ගුරු (*Guru*) | Jupiter | **16** |
| 8 | Shani (शनि) | සෙනසුරු (*Senasuru*) | Saturn | **19** |
| 9 | Budha (बुध) | බුධ (*Budha*) | Mercury | **17** |
| | | | **Total** | **120** |

**Checksum:** 7 + 20 + 6 + 10 + 7 + 18 + 16 + 19 + 17 = **120**. If your code's constants do not sum to 120, they are wrong.

### The fixed sequence (never changes)

```
Ketu → Venus → Sun → Moon → Mars → Rahu → Jupiter → Saturn → Mercury → (wrap to Ketu)
```

This order is **invariant**. Only the *entry point* into the cycle varies from person to person (set by the birth Moon's nakshatra lord). After the starting lord's period completes, the cycle always advances in this exact order and wraps around ([Wikipedia](https://en.wikipedia.org/wiki/Dasha_(astrology)), [ShreeKundli](https://www.shreekundli.com/vedic-astrology/dasha/vimshottari-dasha)). The Sinhala planet names above are the standard ones (confirmable from the Sinhala weekday names: *Iru*-day = Sun, *Sandu*-day = Moon, *Angaharuwā*-da = Mars, *Badā*-da = Budha/Mercury, *Brahaspathin*-da = Guru/Jupiter, *Sikurā*-da = Venus, *Senasurā*-da = Saturn).

---

## 2. Nakshatra → starting lord (the 27-star map)

The first mahadasha (*janma daśā*) is ruled by the **lord of the nakshatra occupied by the natal Moon** — the *janma nakshatra* ([Wikipedia](https://en.wikipedia.org/wiki/Dasha_(astrology)), [Prokerala](https://www.prokerala.com/astrology/vimshottari-dasha.php)). Each nakshatra spans exactly **13°20′ = 800 arc-minutes**, and the 27 nakshatras cycle through the nine lords **three times in the fixed sequence order** ([AstroSight](https://astrosight.ai/kundli/dasha-system-vimshottari-antardasha-pratyantardasha)).

| # | Nakshatra | Sidereal span | Lord | Dasha yrs |
|---|-----------|---------------|------|-----------|
| 1 | Ashwini | 00°00′–13°20′ Aries | Ketu | 7 |
| 2 | Bharani | 13°20′–26°40′ Aries | Venus | 20 |
| 3 | Krittika | 26°40′ Ari – 10°00′ Tau | Sun | 6 |
| 4 | Rohini | 10°00′–23°20′ Taurus | Moon | 10 |
| 5 | Mrigashira | 23°20′ Tau – 06°40′ Gem | Mars | 7 |
| 6 | Ardra | 06°40′–20°00′ Gemini | Rahu | 18 |
| 7 | Punarvasu | 20°00′ Gem – 03°20′ Can | Jupiter | 16 |
| 8 | Pushya | 03°20′–16°40′ Cancer | Saturn | 19 |
| 9 | Ashlesha | 16°40′–30°00′ Cancer | Mercury | 17 |
| 10 | Magha | 00°00′–13°20′ Leo | Ketu | 7 |
| 11 | Purva Phalguni | 13°20′–26°40′ Leo | Venus | 20 |
| 12 | Uttara Phalguni | 26°40′ Leo – 10°00′ Vir | Sun | 6 |
| 13 | Hasta | 10°00′–23°20′ Virgo | Moon | 10 |
| 14 | Chitra | 23°20′ Vir – 06°40′ Lib | Mars | 7 |
| 15 | Swati | 06°40′–20°00′ Libra | Rahu | 18 |
| 16 | Vishakha | 20°00′ Lib – 03°20′ Sco | Jupiter | 16 |
| 17 | Anuradha | 03°20′–16°40′ Scorpio | Saturn | 19 |
| 18 | Jyeshtha | 16°40′–30°00′ Scorpio | Mercury | 17 |
| 19 | Mula | 00°00′–13°20′ Sagittarius | Ketu | 7 |
| 20 | Purva Ashadha | 13°20′–26°40′ Sagittarius | Venus | 20 |
| 21 | Uttara Ashadha | 26°40′ Sag – 10°00′ Cap | Sun | 6 |
| 22 | Shravana | 10°00′–23°20′ Capricorn | Moon | 10 |
| 23 | Dhanishta | 23°20′ Cap – 06°40′ Aqu | Mars | 7 |
| 24 | Shatabhisha | 06°40′–20°00′ Aquarius | Rahu | 18 |
| 25 | Purva Bhadrapada | 20°00′ Aqu – 03°20′ Pis | Jupiter | 16 |
| 26 | Uttara Bhadrapada | 03°20′–16°40′ Pisces | Saturn | 19 |
| 27 | Revati | 16°40′–30°00′ Pisces | Mercury | 17 |

Grouped by lord (each rules three nakshatras), per the classical BPHS grouping ([Wikipedia](https://en.wikipedia.org/wiki/Dasha_(astrology))):

| Lord | Nakshatras ruled |
|------|------------------|
| Ketu | Ashwini, Magha, Mula |
| Venus | Bharani, Purva Phalguni, Purva Ashadha |
| Sun | Krittika, Uttara Phalguni, Uttara Ashadha |
| Moon | Rohini, Hasta, Shravana |
| Mars | Mrigashira, Chitra, Dhanishta |
| Rahu | Ardra, Swati, Shatabhisha |
| Jupiter | Punarvasu, Vishakha, Purva Bhadrapada |
| Saturn | Pushya, Anuradha, Uttara Bhadrapada |
| Mercury | Ashlesha, Jyeshtha, Revati |

---

## 3. Balance of dasha at birth (*daśā śeṣa*)

The Moon is almost never exactly at the start of its nakshatra, so at birth the first mahadasha is **already partly elapsed**. The remaining part — the **balance of dasha** — is proportional to how much of the nakshatra the Moon has *yet to traverse* ([Wikipedia](https://en.wikipedia.org/wiki/Dasha_(astrology)), [AstroSight](https://astrosight.ai/kundli/dasha-system-vimshottari-antardasha-pratyantardasha)).

**Core proportion (the "rule of three"):**

```
fraction_remaining = (800 − minutes_traversed_in_nakshatra) / 800
balance_years      = lord_total_years × fraction_remaining
```

where `minutes_traversed_in_nakshatra` is the Moon's arc-minutes into its current nakshatra (0–800), since one nakshatra = 13°20′ = **800 arc-minutes** ([AstroSight](https://astrosight.ai/kundli/dasha-system-vimshottari-antardasha-pratyantardasha)).

Equivalent day form often quoted (uses a 360-day nominal year — see §6):

```
balance_days = [(800 − minutes_traversed) × 360 × lord_total_years] / 800
```

### Worked example ([AstroSight](https://astrosight.ai/kundli/dasha-system-vimshottari-antardasha-pratyantardasha))
Birth Moon at **Aries 9°36′** → inside **Ashwini** (Ketu, 7 yrs).
- Traversed = 9°36′ = **576 arc-minutes**; remaining = 13°20′ − 9°36′ = 3°44′ = **224 arc-minutes**
- fraction = 224 / 800 = **0.28**
- Balance of Ketu mahadasha = 7 × 0.28 = **1.96 years ≈ 1 y 11 m 15 d**

After this Ketu balance runs out, the native enters **full** Venus (20 y), then full Sun (6 y), Moon (10 y), etc., in the fixed sequence.

> **App-critical sensitivity:** a birth-time error of ~4 minutes can move the Moon across a nakshatra boundary and change the *entire* starting lord and every downstream date ([AstroSight — dasha calculator notes](https://astrosight.ai/dasha-calculator)). Expose birth-time precision and rectification prominently.

---

## 4. Sub-periods: antardasha (bhukti) and deeper levels

Every mahadasha is subdivided into nine **antardaśā** (also *bhukti*; Sinhala **අන්තර් දශාව / භුක්තිය**), one for each graha. Crucially, **the sub-period sequence always begins with the mahadasha lord's own sub-period**, then proceeds in the same fixed Ketu→…→Mercury order. So Ketu mahadasha opens with **Ketu/Ketu**, then Ketu/Venus, Ketu/Sun, … ([Wikipedia](https://en.wikipedia.org/wiki/Dasha_(astrology))).

**Antardasha length formula** ([AstroSight](https://astrosight.ai/kundli/dasha-system-vimshottari-antardasha-pratyantardasha), [ShreeKundli](https://www.shreekundli.com/vedic-astrology/dasha/vimshottari-dasha)):

```
antardasha_years  = (MD_lord_years × AD_lord_years) / 120
antardasha_months = (MD_lord_years × AD_lord_years) / 10      # same thing ×12
```

Because it is proportional and the sub-lords sum to 120, **the nine antardashas always sum back to the parent mahadasha length**. A neat consequence: a planet's *own* antardasha in its *own* mahadasha = `(yrs²)/120` (e.g. Rahu/Rahu = 18×18/120 = 2 y 8 m 12 d) ([AstroSight](https://astrosight.ai/kundli/dasha-system-vimshottari-antardasha-pratyantardasha)).

### Worked antardasha table — Ketu mahadasha (7 years)

Computed as `7 × AD_lord_yrs / 120`, textbook 360-day-year / 30-day-month rounding:

| Antardasha lord | Fraction | Duration (y-m-d) |
|-----------------|----------|------------------|
| Ketu | 7×7/120 | 0 y 4 m 27 d |
| Venus | 7×20/120 | 1 y 2 m 0 d |
| Sun | 7×6/120 | 0 y 4 m 6 d |
| Moon | 7×10/120 | 0 y 7 m 0 d |
| Mars | 7×7/120 | 0 y 4 m 27 d |
| Rahu | 7×18/120 | 1 y 0 m 18 d |
| Jupiter | 7×16/120 | 0 y 11 m 6 d |
| Saturn | 7×19/120 | 1 y 1 m 9 d |
| Mercury | 7×17/120 | 0 y 11 m 27 d |
| **Total** | | **7 y 0 m 0 d** |

(Apply the same `MD×AD/120` rule to every mahadasha to generate its bhukti table.)

### The five-level nesting

The subdivision recurses with the **same proportional rule and same lord order** at every level ([Prokerala](https://www.prokerala.com/astrology/vimshottari-dasha.php), [AstroSight](https://astrosight.ai/kundli/dasha-system-vimshottari-antardasha-pratyantardasha)):

| Level | Sanskrit | Formula (from parent) |
|-------|----------|-----------------------|
| 1 | Mahādaśā (MD) | fixed lord-years |
| 2 | Antardaśā / Bhukti (AD) | parent × AD_yrs / 120 |
| 3 | Pratyantardaśā (PD) | parent_len × PD_yrs / 120 |
| 4 | Sūkṣma-daśā | parent_len × yrs / 120 |
| 5 | Prāṇa-daśā | parent_len × yrs / 120 |

Each level always **starts with its parent lord's own sub-period** and runs the fixed nine-planet sequence. Most Sri Lankan reading practice works to the antardasha (bhukti) level, occasionally pratyantardasha ([Prokerala](https://www.prokerala.com/astrology/vimshottari-dasha.php)).

---

## 5. Sri Lankan (Sinhala) practice vs pan-Indian Jyotisha

- **Primary system.** Sri Lankan Sinhala astrology (*nekath / ජ්‍යොතිෂ*) is sidereal Vedic astrology and uses **Vimshottari as the dominant daśā** (Sinhala **මහ දශාව / *maha daśāwa*** for the mahadasha), on the **Lahiri sidereal** framework — same year-lengths and sequence as this note ([Clickastro](https://www.clickastro.com/blog/sri-lanka-astrology/), [LankaWisdom](https://lankawisdom.com/astrology.html)). Sinhala horoscope (*hando/kendaraya*) reports typically project dasa-based predictions decades ahead.
- **Nekath terminology.** The nakshatra is *nekatha* (**නැකත**); birth stars are also grouped socially into *Deva / Manuṣya / Rākṣasa* (god / human / demon) classes and into *Ādi / Madhya / Antya* thirds for match-making (*porondam*), which is a **local overlay** on top of the same 27-star scheme, not a change to the dasha math ([LankaWisdom](https://lankawisdom.com/astrology.html)).
- **Charts used.** Sri Lankan readers lean heavily on both the **Lagna (රාශි) chart and the Navamsa (නවාංශක)**; the dasha is read against these ([LankaWisdom](https://lankawisdom.com/astrology.html)). This is a practice emphasis, not a numeric difference.
- **What is the same:** the nine year-lengths, the 120-year total, the fixed sequence, the nakshatra→lord map, and the balance/antardasha formulae are **identical** to pan-Indian Parashari Vimshottari. There is **no Sri-Lanka-specific alteration to the app-critical numbers.**

### Other dashas occasionally used
BPHS lists many nakshatra (*udu*) dashas; only Vimshottari and **Ashtottari** are in common vogue, and Ashtottari appears in some Sri Lankan and South Indian practice as a **conditional** cross-check ([Wikipedia](https://en.wikipedia.org/wiki/Dasha_(astrology)), [ShreeKundli — Ashtottari](https://www.shreekundli.com/vedic-astrology/dasha/ashtottari-dasha)).

**Ashtottari daśā** — total **108 years**, **eight** grahas (drops Ketu), applied conditionally (classically when Rahu is in a kendra/trikona from the lagna lord and/or for Krishna-paksha births) ([ShreeKundli — Ashtottari](https://www.shreekundli.com/vedic-astrology/dasha/ashtottari-dasha), [Satyori](https://satyori.com/jyotish/dasha/ashtottari/)):

| Lord | Years |
|------|-------|
| Sun | 6 |
| Moon | 15 |
| Mars | 8 |
| Mercury | 17 |
| Saturn | 10 |
| Jupiter | 19 |
| Rahu | 12 |
| Venus | 21 |
| **Total** | **108** |

Ashtottari's *own* lord order runs Sun → Moon → Mars → Mercury → Saturn → Jupiter → Rahu → Venus. For the app, treat Vimshottari as canonical; Ashtottari is a possible later feature, not core.

---

## 6. Uncertainty flag — length of the Vimshottari "year" (affects exact dates, not sequence)

There is a genuine, unresolved divergence in how long one Vimshottari "year" is in days. This **does not** change the year-*counts* or the sequence, but it shifts the exact calendar dates of period changes, and the drift compounds with age ([ShyamasundaraDasa — How Long is a Year](https://shyamasundaradasa.com/jyotish/resources/articles/how_long_year/how_long_year_1.html)):

| Convention | Days/year | Notes |
|------------|-----------|-------|
| Savana (nominal) | **360** | Traditional 30-day-month arithmetic; gives the clean textbook antardasha tables (§4). |
| Julian solar | **365.25** | Most common in modern software; Phaladipika and many acharyas use a 365-day solar year. |
| Tropical | 365.2422 | Used by some engines. |
| Sidereal | 365.2564 | Used by a minority. |

The 360 vs 365.25 gap accrues to **~31.5 days after 6 years, ~6 months after 35 years, ~1 full year after ~70 years** ([ShyamasundaraDasa](https://shyamasundaradasa.com/jyotish/resources/articles/how_long_year/how_long_year_1.html)). **Decision needed for the app:** pick one year-length constant and document it; **365.25** is the most defensible modern default (matches Swiss-Ephemeris-based engines and most Indian/Sri Lankan software), while **360** reproduces classical hand-calculated tables. Whichever is chosen, keep it consistent across all five levels.

Other minor uncertainties:
- The Sinhala planet/graha names in §1 are the standard forms attested by the Sinhala weekday names; regional/formal Sanskrit-derived variants (e.g. *Chandra*, *Shani*, *Brahaspathi*) also appear in almanacs. Not app-affecting.
- Sri Lankan sources confirm Vimshottari + Lahiri usage but rarely publish the raw formulae; the numeric rules above are cross-checked against pan-Indian authoritative sources, which the Sri Lankan tradition shares.

---

## Verification (independent check)

Independent adversarial fact-check performed 2026-07-04 against authoritative sources. Every app-critical numeric claim was re-derived or re-sourced and attempts to refute failed. **No errors found; no corrections required.**

**Confirmed:**

- **Nine year-lengths & 120-year total.** Ketu 7, Venus 20, Sun 6, Moon 10, Mars 7, Rahu 18, Jupiter 16, Saturn 19, Mercury 17 → sum 120. Confirmed ([Wikipedia — Dasha](https://en.wikipedia.org/wiki/Dasha_(astrology))).
- **Fixed sequence.** Ketu→Venus→Sun→Moon→Mars→Rahu→Jupiter→Saturn→Mercury (wrapping). Confirmed; equivalent to the commonly-quoted Sun→Moon→Mars→Rahu→Jupiter→Saturn→Mercury→Ketu→Venus cycle (same ring, different entry point).
- **Nakshatra → lord map (27 stars).** Krittika=Sun, Rohini=Moon, Ardra=Rahu (18y), Punarvasu=Jupiter (16y), and the three-fold grouping all confirmed ([Wikipedia](https://en.wikipedia.org/wiki/Dasha_(astrology))). Nakshatra span 13°20′ = 800 arc-minutes confirmed.
- **Balance-of-dasha worked example.** Aries 9°36′ = 576′ traversed, 224′ remaining, 224/800 = 0.28, 7×0.28 = 1.96 y ≈ 1y 11m 15d. Re-derived independently, matches.
- **Antardasha formula & Ketu-MD table.** `MD×AD/120` re-computed for all nine Ketu sub-periods (0y4m27d … total 7y0m0d) and Rahu/Rahu = 18²/120 = 2y8m12d — all arithmetic matches.
- **Ashtottari.** 108-year total, 8 grahas (drops Ketu), Sun 6 / Moon 15 / Mars 8 / Mercury 17 / Saturn 10 / Jupiter 19 / Rahu 12 / Venus 21 (sum 108), order Sun→Moon→Mars→Mercury→Saturn→Jupiter→Rahu→Venus, conditional/nimittika application. Confirmed ([ShreeKundli — Ashtottari](https://www.shreekundli.com/vedic-astrology/dasha/ashtottari-dasha), [Wikipedia](https://en.wikipedia.org/wiki/Dasha_(astrology))).
- **Year-length divergence & drift.** 360 vs 365.25 → ~31.5 d after 6 y, ~6 mo after 35 y, ~1 y after 70 y confirmed verbatim; Phaladipika/Siddhanta Siromani favour the 365-day solar year, Savana 360 gives clean textbook tables ([ShyamasundaraDasa — How Long is a Year](https://shyamasundaradasa.com/jyotish/resources/articles/how_long_year/how_long_year_1.html)). Tropical 365.2422 d and sidereal 365.2564 d are correct astronomical values.
- **Sri Lankan sidereal-Lahiri basis.** Sinhala astrology uses the sidereal zodiac with Lahiri (Chitrapaksha) ayanamsa for kendraya and panchanga/litha; no Sri-Lanka-specific alteration to the app-critical dasha numbers was found. Confirmed.

**Not independently verifiable (non-app-critical):** exact regional Sinhala transliterations of graha names (attested via Sinhala weekday names, which check out) and the precise classical trigger conditions for Ashtottari — neither affects the app's numeric constants.
