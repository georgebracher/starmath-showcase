# Panchanga — the five limbs

The **Panchanga** (Sanskrit *pañcāṅga*, "five limbs"; Sinhala **පංචාංගය** *panchāngaya*) is the Hindu/Sinhala almanac. It resolves any instant of time into five interlocking quantities, all derived from just the **Sun's and Moon's ecliptic longitudes** plus the **civil day**. In Sri Lanka the printed almanac is the **පංචාංග ලිත** (*Panchanga Litha*; *litha* = almanac/ephemeris), and the practice of reading it to pick auspicious moments is **නැකත්** (*nekath / nakath*) — see [suhadaastrology.lk on Nakath](https://suhadaastrology.lk/blog/auspicious-times-sacred-moments-nakath-sri-lankan-culture).

The five limbs are: **Tithi** (තිථි, lunar day), **Vara** (වාර, weekday), **Nakshatra** (නක්ෂත්‍ර / නැකත, lunar mansion), **Yoga** (යෝග, Sun+Moon combination), and **Karana** (කරණ, half-tithi). Four of the five are functions of the Moon's motion, which is why Jyotisha treats Moon accuracy as the most critical input [Panchangam — Wikipedia](https://en.wikipedia.org/wiki/Panchangam).

> **Sri Lanka vs pan-Indian Jyotisha.** The *mathematics* below is identical to mainstream Vedic practice, computed on **sidereal (nirayana) longitudes with the Lahiri / Chitrapaksha ayanamsa** — the same ayanamsa Indian ephemerides use. What is *distinctly Sri Lankan* is the vernacular Sinhala vocabulary, the **Poya** full-moon days as civil/Buddhist holidays keyed to the Purnima tithi, the Litha almanac tradition (the first modern national ephemeris, *Apa Panchanga Litha*, was written by Don Pilip De Silva Apa in 1857 [Sri Lanka astrology overview](https://lankawisdom.com/astrology.html)), and flagship nekath events such as the Sinhala & Tamil New Year (*Aluth Avurudda*) auspicious-time rituals. Terminology is local; the underlying jyotisha is shared.

---

## Ayanamsa dependence — the engineering summary (read this first)

This is the single most load-bearing fact for the app. Whether a limb changes when you apply the Lahiri ayanamsa depends on whether it is built from a **difference**, a **sum**, or an **absolute** longitude:

| Limb | Built from | Ayanamsa-dependent? | Must feed it sidereal (Lahiri) longitudes? |
|------|-----------|---------------------|--------------------------------------------|
| **Tithi** | Moon − Sun (difference) | **No** — ayanamsa cancels | No (identical in tropical or sidereal) |
| **Karana** | Moon − Sun (difference) | **No** — ayanamsa cancels | No |
| **Vara** | Civil day / sunrise | **No** | No |
| **Nakshatra** | Moon (absolute) | **Yes** | **Yes — Lahiri sidereal Moon** |
| **Yoga** | Moon + Sun (**sum**) | **Yes** | **Yes — Lahiri sidereal Sun & Moon** |

Why: sidereal longitude = tropical − ayanamsa *A*. A **difference** `(Moon−A)−(Sun−A) = Moon−Sun` loses *A* entirely, so tithi and karana are the same in either zodiac [ayanamsa & difference invariance](https://astrosight.ai/learn-astrology/sidereal-vs-tropical-zodiac). But a **sum** `(Moon−A)+(Sun−A) = Moon+Sun−2A` shifts by **2A** (≈ 48° for today's Lahiri value of ~24°), which is ~3.6 yoga-steps — so the **yoga limb genuinely changes** with the ayanamsa and **must** be computed on Lahiri sidereal longitudes.

> ⚠️ **Common trap to avoid.** Some web sources say "yoga is independent of ayanamsa." That is true only of the *general astrological* sense of "yoga" (an aspect/angular separation, a difference). The **panchanga nitya-yoga is a SUM**, not a difference, and is defined on **nirayana (sidereal) longitudes** [Nityayoga — Wikipedia](https://en.wikipedia.org/wiki/Nityayoga). Do not conflate the two — use the Lahiri sidereal sum.

Throughout, let `S` = Sun's longitude and `M` = Moon's longitude, both in degrees `[0,360)`. Use **Lahiri sidereal** values (the difference-based limbs will come out the same regardless, so a single sidereal pipeline is safe for all five).

---

## 1. Tithi (තිථි) — the lunar day

**Definition.** A tithi is the interval during which the Moon's elongation from the Sun increases by exactly **12°**. There are **30 tithis** in a synodic (lunar) month, since 360° / 12° = 30 [Panchangam — Wikipedia](https://en.wikipedia.org/wiki/Panchangam). Because the Moon's orbit is elliptical, a tithi's clock-length varies from roughly **21.5 to 26 hours** [Tithi calculation](https://www.prokerala.com/astrology/tithi/), so a tithi can be skipped (*kshaya*) or repeated (*adhika*) relative to civil days.

**Computation.**

```
elong  = (M − S) mod 360        # Moon's elongation ahead of Sun, 0..360
tithi  = floor(elong / 12) + 1  # integer 1..30
frac   = (elong mod 12) / 12    # 0..1 fraction elapsed within the tithi
```

(Some libraries write this as `ceil(elong/12)`, which yields the same 1..30 index for the half-open convention [VedicDateTime formulas](https://gist.github.com/prajwalkpatil/865d54b9453a6902f55800e43280da7c).)

**Paksha (fortnight).** Tithis 1–15 are the **waxing** fortnight, **Shukla / Gaura Paksha** — Sinhala **පුර පක්ෂය** *pura pakshaya*; tithis 16–30 are the **waning** fortnight, **Krishna / Vadhya Paksha** — Sinhala **අව පක්ෂය** *ava pakshaya* [Paksha — Wikipedia](https://en.wikipedia.org/wiki/Paksha). The names repeat 1–14 in each paksha; the 15th differs:

- **Tithi 15** = **Purnima** (full moon) — Sinhala **පසළොස්වක පොහොය** *pasalosvaka poya* ("15th poya"). This is a **Poya** civil/religious holiday in Sri Lanka [Poya — Wikipedia](https://en.wikipedia.org/wiki/Poya).
- **Tithi 30** = **Amavasya** (new moon) — Sinhala **අමාවක** *amāvaka*.

Within Krishna paksha the name index is `tithi − 15` (so tithi 16 = Krishna Pratipada, tithi 29 = Krishna Chaturdashi, tithi 30 = Amavasya).

### The 30 tithis

| # | Paksha | Tithi name | Type (5-fold) | Presiding deity |
|---|--------|-----------|---------------|-----------------|
| 1 | Shukla | Pratipada (Prathama) | Nanda | Agni |
| 2 | Shukla | Dwitiya | Bhadra | Brahma |
| 3 | Shukla | Tritiya | Jaya | Gauri |
| 4 | Shukla | Chaturthi | Rikta | Ganesha / Yama |
| 5 | Shukla | Panchami | Purna | Naga (Sarpa) |
| 6 | Shukla | Shashthi | Nanda | Kartikeya (Skanda) |
| 7 | Shukla | Saptami | Bhadra | Surya |
| 8 | Shukla | Ashtami | Jaya | Rudra / Shiva |
| 9 | Shukla | Navami | Rikta | Durga |
| 10 | Shukla | Dashami | Purna | Yama / Dharmaraja |
| 11 | Shukla | Ekadashi | Nanda | Vishvedevas / Vishnu |
| 12 | Shukla | Dwadashi | Bhadra | Vishnu (Hari) |
| 13 | Shukla | Trayodashi | Jaya | Kama (Kamadeva) |
| 14 | Shukla | Chaturdashi | Rikta | Shiva / Kali |
| 15 | Shukla | **Purnima** (full moon) | Purna | Chandra (Moon) |
| 16 | Krishna | Pratipada | Nanda | Agni |
| 17 | Krishna | Dwitiya | Bhadra | Brahma |
| 18 | Krishna | Tritiya | Jaya | Gauri |
| 19 | Krishna | Chaturthi | Rikta | Ganesha / Yama |
| 20 | Krishna | Panchami | Purna | Naga (Sarpa) |
| 21 | Krishna | Shashthi | Nanda | Kartikeya |
| 22 | Krishna | Saptami | Bhadra | Surya |
| 23 | Krishna | Ashtami | Jaya | Rudra / Shiva |
| 24 | Krishna | Navami | Rikta | Durga |
| 25 | Krishna | Dashami | Purna | Yama / Dharmaraja |
| 26 | Krishna | Ekadashi | Nanda | Vishvedevas / Vishnu |
| 27 | Krishna | Dwadashi | Bhadra | Vishnu (Hari) |
| 28 | Krishna | Trayodashi | Jaya | Kama |
| 29 | Krishna | Chaturdashi | Rikta | Shiva / Kali |
| 30 | Krishna | **Amavasya** (new moon) | Purna | Pitris (ancestors) |

Deity attributions from [Clickastro tithi list](https://www.clickastro.com/blog/tithi-list/); minor variation exists between texts (e.g. some assign Purnima to Vishvadevas and Ekadashi to Vishvedevas rather than Vishnu — flagged as an uncertainty below).

**5-fold quality classification** (used for muhurta/nekath auspiciousness — relevant to rarity/quality scoring). Each name-position 1–15 within a paksha maps to one of five repeating groups [Tithi types](https://www.clickastro.com/blog/tithi-list/):

| Group | Positions (in each paksha) | Character |
|-------|----------------------------|-----------|
| **Nanda** (joy) | 1, 6, 11 | Celebration, new ventures |
| **Bhadra** (welfare) | 2, 7, 12 | Stable, good for most ceremonies |
| **Jaya** (victory) | 3, 8, 13 | Strength, conflict, competition |
| **Rikta** (empty) | 4, 9, 14 | Inauspicious for beginnings; good for destructive/removal acts |
| **Purna** (full) | 5, 10, 15 (and 30) | Complete, broadly auspicious |

---

## 2. Vara (වාර) — the weekday and its planetary lord

**Definition.** The **vara** is the civil weekday, each ruled by one of the seven classical grahas. Crucially, in Jyotisha the vara is reckoned **from local sunrise to the next sunrise** — not midnight to midnight — because the Sun "demarcates the period into day (*aho*) and night (*rātri*)" [hora/vara reckoning](https://www.myzodiaq.in/en/online-library/panchang/hora-and-choghadiya/hora-shastra-the-secret-of-time-and-planetary-energy-in-vedic-astrology). For the app: the vara-lord in force at a timestamp is the lord of the weekday whose sunrise most recently preceded it.

**The seven varas.**

| Order | Sanskrit vara | Planetary lord (graha) | English day | Sinhala day |
|-------|---------------|------------------------|-------------|-------------|
| 1 | Ravivāra / Bhānuvāra | **Surya** (Sun) | Sunday | ඉරිදා *iridā* |
| 2 | Somavāra / Induvāra | **Chandra** (Moon) | Monday | සඳුදා *sandudā* |
| 3 | Mangalavāra / Bhaumavāra | **Mangala** (Mars) | Tuesday | අඟහරුවාදා *angaharuwādā* |
| 4 | Budhavāra / Saumyavāra | **Budha** (Mercury) | Wednesday | බදාදා *badādā* |
| 5 | Guruvāra / Brihaspativāra | **Guru / Brihaspati** (Jupiter) | Thursday | බ්‍රහස්පතින්දා *brahaspatindā* |
| 6 | Shukravāra | **Shukra** (Venus) | Friday | සිකුරාදා *sikurādā* |
| 7 | Shanivāra / Sthiravāra | **Shani** (Saturn) | Saturday | සෙනසුරාදා *senasurādā* |

Sinhala names and their transparent planetary etymology (e.g. *iridā* from *iru* = Sun) are documented at [days of the week in Sinhala](https://preply.com/en/blog/days-of-the-week-in-sinhala/). In Sri Lanka **Sunday (iridā) is counted as the first day** of the week, following the ancient sun-first astrological order.

**Why this order?** The weekday sequence is the *fingerprint* of the **hora (planetary-hour) cycle** in the **Chaldean order** — planets ranked by apparent speed, slowest→fastest: **Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon**. Each sunrise-to-sunrise day is split into 24 horas, the first hora of the day taking that day's lord; stepping 24 horas through the Chaldean cycle lands on the next day's lord (24 mod 7 = 3 steps → Sun → Moon → Mars → Mercury → Jupiter → Venus → Saturn), reproducing the weekday order above [planetary hours / Chaldean order](https://www.renaissanceastrology.com/planetaryhoursarticle.html). The vara is the only limb with no dependence on Sun/Moon longitude — it comes straight from the civil calendar. A widely used integer form is `weekday = (⌊JD + 1.5⌋) mod 7` with 0 = Sunday (exact constant depends on the JD/sunrise convention — see uncertainties).

---

## 3. Nakshatra (නක්ෂත්‍ර / නැකත) — the lunar mansion

**Definition.** The nakshatra is the **sidereal** asterism the **Moon** occupies. The 360° sidereal ecliptic is split into **27 equal mansions of 13°20′ (= 13.333°, or 800 arcminutes) each** [Panchangam — Wikipedia](https://en.wikipedia.org/wiki/Panchangam).

**Computation (ayanamsa-dependent — feed it the Lahiri sidereal Moon).**

```
nakshatra = floor( (M_sidereal mod 360) / (13 + 1/3) ) + 1   # 1..27
pada      = floor( (M_sidereal mod 360) / (3 + 1/3) ) mod 4 + 1  # quarter, 1..4
```

Each nakshatra subdivides into 4 **padas** of 3°20′. Full name list, lords (Vimshottari), symbols and the Abhijit-nakshatra caveat are in the dedicated **[nakshatra note](./nakshatra.md)** — cross-reference it rather than duplicating here. The one point that matters for *this* readout: nakshatra shares its 13°20′ grid with the yoga limb, but nakshatra runs on the Moon's **absolute** sidereal longitude while yoga runs on the **sum**.

---

## 4. Yoga (යෝග) — the 27 nitya-yogas

**Definition.** A (nitya-) yoga is the interval during which the **sum of the nirayana longitudes of the Sun and Moon** increases by **13°20′ (800 arcminutes)**. There are **27 yogas**, since 360° / 13°20′ = 27 [Nityayoga — Wikipedia](https://en.wikipedia.org/wiki/Nityayoga). Do not confuse these *panchanga* nitya-yogas with the hundreds of *combinational* yogas of natal astrology — different concept, same word.

**Computation (ayanamsa-dependent — SUM, so Lahiri matters; see the engineering summary).**

```
total = (S_sidereal + M_sidereal) mod 360     # sidereal SUM, 0..360
yoga  = floor( total / (13 + 1/3) ) + 1        # integer 1..27
```

[VedicDateTime](https://gist.github.com/prajwalkpatil/865d54b9453a6902f55800e43280da7c) implements exactly this: `ceil( ((sun_nirayana + moon_nirayana) mod 360) * 27 / 360 )`.

Durations: mean **22 h 35 m 44.7 s**, ranging **20 h 52 m 58 s → 24 h 36 m 24 s**; the full 27-yoga cycle spans ~26 d 10 h [Nityayoga — Wikipedia](https://en.wikipedia.org/wiki/Nityayoga).

### The 27 nitya-yogas

| # | Yoga | Meaning | # | Yoga | Meaning |
|---|------|---------|---|------|---------|
| 1 | Vishkambha | Support/pole | 15 | Vajra | Thunderbolt |
| 2 | Priti | Love | 16 | Siddhi | Success |
| 3 | Ayushman | Longevity | 17 | Vyatipata | Calamity ⚠ |
| 4 | Saubhagya | Good fortune | 18 | Variyan / Variyana | Comfort |
| 5 | Shobhana | Splendour | 19 | Parigha | Obstruction ⚠ |
| 6 | Atiganda | Danger ⚠ | 20 | Shiva | Auspicious |
| 7 | Sukarma | Good deeds | 21 | Siddha | Accomplished |
| 8 | Dhriti | Steadiness | 22 | Sadhya | Attainable |
| 9 | Shula | Spear ⚠ | 23 | Shubha | Auspicious |
| 10 | Ganda | Obstacle ⚠ | 24 | Shukla | Bright |
| 11 | Vriddhi | Growth | 25 | Brahma | Creator |
| 12 | Dhruva | Fixed/steady | 26 | Aindra / Indra | Of Indra |
| 13 | Vyaghata | Injury ⚠ | 27 | Vaidhriti | Separation ⚠ |
| 14 | Harshana | Joy | | | |

Names from [Nityayoga — Wikipedia](https://en.wikipedia.org/wiki/Nityayoga) and [mPanchang 27 nitya-yogas](https://www.mpanchang.com/articles/astrology/know-your-personality-with-nitya-yogas/). The ⚠ mark the traditionally inauspicious yogas — **Vishkambha, Atiganda, Shula, Ganda, Vyaghata, Vajra, Vyatipata, Parigha, Vaidhriti** are the ones classically flagged for avoidance in nekath/muhurta (useful for quality scoring; some texts include Vishkambha's first ghatikas only).

---

## 5. Karana (කරණ) — the half-tithi

**Definition.** A karana is **half a tithi**: the interval during which the Moon−Sun elongation increases by **6°**. A lunar month therefore contains **60 karanas** (30 tithis × 2) [Karana (pañcāṅga) — Wikipedia](https://en.wikipedia.org/wiki/Kara%E1%B9%87a_(pa%C3%B1c%C4%81%E1%B9%85ga)). But only **11 karana names** are used: **7 movable** (*chara*) that cycle, and **4 fixed** (*sthira*) that each occur exactly once per month.

**Computation (ayanamsa-independent — a difference, like tithi).**

```
elong = (M − S) mod 360
k     = floor(elong / 6)          # 0..59, the karana ordinal within the lunar month
```

Map the 0-indexed ordinal `k` to a name:

| Ordinal `k` | Karana | Fixed/Movable |
|-------------|--------|---------------|
| 0 | **Kimstughna** (Kintughna) | Fixed — 1st half of Shukla Pratipada |
| 1 … 56 | **Bava, Balava, Kaulava, Taitila, Gara, Vanija, Vishti** — repeating, `name = ((k−1) mod 7)` | Movable (7 × 8 = 56 occurrences) |
| 57 | **Shakuni** | Fixed — 2nd half of Krishna Chaturdashi (tithi 29) |
| 58 | **Chatushpada** | Fixed — 1st half of Amavasya (tithi 30) |
| 59 | **Naga** | Fixed — 2nd half of Amavasya |

This reproduces the canonical sequence: the month opens with Kimstughna, then the seven movable karanas cycle **eight times** (positions `k=1..56`), then close with Shakuni → Chatushpada → Naga [Karana (pañcāṅga) — Wikipedia](https://en.wikipedia.org/wiki/Kara%E1%B9%87a_(pa%C3%B1c%C4%81%E1%B9%85ga)). Total = 1 + 56 + 3 = 60; fixed = Kimstughna + Shakuni + Chatushpada + Naga = 4. Because tithi `t` (1-indexed) spans ordinals `k = 2t−2` (first half) and `2t−1` (second half), you can also derive the two karanas of a known tithi directly [VedicDateTime](https://gist.github.com/prajwalkpatil/865d54b9453a6902f55800e43280da7c).

### The 11 karanas

| # | Karana | Type | Note |
|---|--------|------|------|
| 1 | **Bava** | Movable (*chara*) | Auspicious |
| 2 | **Balava** | Movable | Auspicious |
| 3 | **Kaulava** | Movable | Auspicious |
| 4 | **Taitila** | Movable | Auspicious |
| 5 | **Gara (Garaja)** | Movable | Mixed |
| 6 | **Vanija** | Movable | Auspicious (trade) |
| 7 | **Vishti (Bhadra)** | Movable | **Most inauspicious** — avoid for new work ⚠ |
| 8 | **Shakuni** | Fixed (*sthira*) | Inauspicious |
| 9 | **Chatushpada** | Fixed | Inauspicious |
| 10 | **Naga** | Fixed | Inauspicious |
| 11 | **Kimstughna** | Fixed | Inauspicious (but its close, being the very start of the month, is sometimes treated as neutral) |

**Vishti = Bhadra** is singled out as the most inauspicious karana; muhurta/nekath explicitly avoids it for beginnings [Vishti/Bhadra karana](https://astroask.com/bhadra-tithi-vishti-karana/). Of the 11, roughly seven are treated as auspicious/neutral and four (the fixed set) plus Vishti as inauspicious [karana auspiciousness](https://www.astrogle.com/astrology/27-yogas-11-karanas-panchangam.html).

---

## How the five limbs assemble the "many things at once" readout

For a given instant, feeding **Lahiri sidereal** Sun `S` and Moon `M`:

```
elong  = (M − S) mod 360
tithi  = floor(elong / 12) + 1                       # 1..30  (Shukla 1..15, Krishna 16..30)
karana = floor(elong / 6)                            # 0..59 → 11-name table above
naksh  = floor((M mod 360) / 13.3333) + 1            # 1..27  (see nakshatra note)
yoga   = floor(((S + M) mod 360) / 13.3333) + 1      # 1..27
vara   = weekday lord in force at the moment's local sunrise   # Sun..Saturn
```

- **Tithi, karana** → depend on the Moon−Sun **difference**; ayanamsa cancels, so tropical or sidereal give the same answer.
- **Nakshatra** → Moon's **absolute** sidereal position; **Lahiri required**.
- **Yoga** → Sun+Moon **sum**; **Lahiri required** (it is *not* ayanamsa-invariant — the recurring web myth).
- **Vara** → purely civil, from local sunrise, independent of both.

That five-tuple `(tithi, vara, nakshatra, yoga, karana)` is exactly what a Sri Lankan Panchanga Litha prints for each day, and what a nekath astrologer reads to judge auspiciousness [Nakath / five limbs](https://suhadaastrology.lk/blog/auspicious-times-sacred-moments-nakath-sri-lankan-culture).

---

## Sources

- [Panchangam — Wikipedia](https://en.wikipedia.org/wiki/Panchangam)
- [Nityayoga — Wikipedia](https://en.wikipedia.org/wiki/Nityayoga)
- [Karana (pañcāṅga) — Wikipedia](https://en.wikipedia.org/wiki/Kara%E1%B9%87a_(pa%C3%B1c%C4%81%E1%B9%85ga))
- [Paksha — Wikipedia](https://en.wikipedia.org/wiki/Paksha)
- [Poya — Wikipedia](https://en.wikipedia.org/wiki/Poya)
- [Nakath in Sri Lankan culture — suhadaastrology.lk](https://suhadaastrology.lk/blog/auspicious-times-sacred-moments-nakath-sri-lankan-culture)
- [Sri Lanka astrology overview — lankawisdom.com](https://lankawisdom.com/astrology.html)
- [Days of the week in Sinhala — Preply](https://preply.com/en/blog/days-of-the-week-in-sinhala/)
- [VedicDateTime formulas (GSoC) — GitHub gist](https://gist.github.com/prajwalkpatil/865d54b9453a6902f55800e43280da7c)
- [27 Nitya Yogas — mPanchang](https://www.mpanchang.com/articles/astrology/know-your-personality-with-nitya-yogas/)
- [27 Yogas & 11 Karanas — Astrogle](https://www.astrogle.com/astrology/27-yogas-11-karanas-panchangam.html)
- [Tithi list & types — Clickastro](https://www.clickastro.com/blog/tithi-list/)
- [Tithi calculator — Prokerala](https://www.prokerala.com/astrology/tithi/)
- [Vishti/Bhadra karana — AstroAsk](https://astroask.com/bhadra-tithi-vishti-karana/)
- [Hora / vara reckoning — myZodiaq](https://www.myzodiaq.in/en/online-library/panchang/hora-and-choghadiya/hora-shastra-the-secret-of-time-and-planetary-energy-in-vedic-astrology)
- [Planetary hours / Chaldean order — Renaissance Astrology](https://www.renaissanceastrology.com/planetaryhoursarticle.html)
- [Sidereal vs tropical & difference-invariance — AstroSight](https://astrosight.ai/learn-astrology/sidereal-vs-tropical-zodiac)
- Cross-reference: [nakshatra note](./nakshatra.md) (27 mansions, padas, Vimshottari lords)
