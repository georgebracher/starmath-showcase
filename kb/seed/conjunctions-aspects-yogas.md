# Conjunctions, aspects & yogas

Seed reference for **Star Math Mansplained** — the rarity engine for sidereal (Lahiri / Chitrapaksha) planetary configurations, framed for Sri Lankan traditional astrology (Sinhala Jyotisha / *nekath* නැකත්). This note defines the building blocks the rarity ranker sits on: **graha yuti** (conjunction), **graha drishti** (aspect), **astangata** (combustion), **graha yuddha** (planetary war), the classical **yogas**, and the notable **mundane** events (Jupiter–Saturn great conjunctions, stelliums, grand alignments).

> **Doctrine note.** Sri Lankan traditional astrology is *Parāśari* sidereal Vedic astrology — the aspect / combustion / yoga rules below are the pan-Indian doctrine of the *Brihat Parashara Hora Shastra* (BPHS), and Sri Lanka inherits them essentially unchanged. What is *distinctly Sri Lankan* is (a) the sidereal **Litha** (ලිත, almanac) and *nekath* muhurta layer, and (b) *porondam* (පොරොන්දම්) marriage matching. Those local divergences are flagged in their own section and throughout. Where a rule is genuinely contested or a source looked unreliable, it is flagged rather than smoothed over.

---

## 1. The sidereal frame (why the math must be Lahiri)

Every conjunction/aspect/combustion test below is computed on **sidereal** longitudes. Sri Lankan practice uses the **Lahiri (Chitrapaksha)** ayanāṃśa — the same national standard adopted by India's Calendar Reform Committee (chaired by Meghnad Saha) in 1955–56, which fixes the star **Chitrā / Spica (α Virginis) at exactly 180° (0° sidereal Libra)** ([Wikipedia: Ayanāṃśa](https://en.wikipedia.org/wiki/Ayan%C4%81%E1%B9%83%C5%9Ba); [Jagannath Hora](https://jagannathhora.com/lahiri-ayanamsa-value/)).

| Quantity | Value | Note |
|---|---|---|
| Lahiri ayanāṃśa at **J2000.0** (2000-01-01) | **≈ 23°51′ (23.85°)** | Standard reference; per N.C. Lahiri ([Handwiki/Alchetron summaries](https://handwiki.org/wiki/Unsolved:Ayanamsa)) |
| Approx. rate of increase | **≈ 50.3″ / year** | Precession of the equinoxes ([Jagannath Hora](https://jagannathhora.com/lahiri-ayanamsa-value/)) |
| Value ~2020 / ~2026 | **≈ 24°06′ / ≈ 24°11′–24°12′** | See uncertainty flag below |

> **Uncertainty flag (ayanāṃśa).** A live scrape of Jagannath Hora returned 2020-01-01 = 24°06′21″, 2025-01-01 = 24°06′53″, 2026-01-01 = 24°07′47″ — but those year-to-year increments (~32″ over five years) are internally inconsistent with the stated ~50″/yr rate, so the scrape is likely garbled. Trust the **Swiss Ephemeris `SE_SIDM_LAHIRI`** value at runtime, not this table. Exact ayanāṃśa values belong to the dedicated *ayanamsa* KB note; this note only needs the frame.

Because the frame is lunar-first in Sri Lanka (birth **Moon sign / nakshatra** dominate over the Sun sign — [lankawisdom](https://lankawisdom.com/astrology.html)), several of the "rare" configurations the app ranks are Moon-anchored (Gaja Kesari, Chandra-Mangala, Kemadruma).

---

## 2. Graha Yuti (ග්‍රහ යුති) — conjunction

**Definition.** *Graha yuti* (Sanskrit *yuti* = "union"; Sinhala often *graha ekwīma*, planetary union) = two or more grahas occupying the **same rāśi (sign)**. This whole-sign definition is the classical Jyotisha default and is what most Sri Lankan chart (*kendraya*, කේන්ද්‍රය) work uses ([vedicka](https://vedicka.com/planetary-conjunctions-vedic/); [planetarypositions](https://planetarypositions.com/yoga/2014/10/30/conjunction-planets-grah-yudh/)).

### Two orb conventions the engine must support

| Convention | Rule | Use in the app |
|---|---|---|
| **Same-sign (bhāva/rāśi) yuti** | Both planets in the same 30° sign, regardless of degree gap | Classical default — the "is there a yuti at all" test |
| **Degree-orb (close) yuti** | Planets within a tight arc, typically **~8°–10°** (some use up to the combustion orb of the wider planet) | Intensity / "tight conjunction" ranking; not classical but standard in modern practice ([amitkumarjha](https://www.amitkumarjha.com/blog/astrology/Powerful-Planetary-Conjunctions-Yogas-Effects-Remedies-and-Vedic-Secrets-38)) |

Practical stance for the ranker: treat **same-sign** as the yes/no yoga condition, and layer a **degree orb** (≈8°, tightening toward exact) purely as a *rarity/intensity multiplier*. A same-sign yuti with a 25° gap is astrologically real but weak; a 0.5° yuti is both rare and potent.

> **Edge cases.** (1) A yuti can straddle a sign boundary in *appearance* — e.g. planets at 29° Aries and 1° Taurus are ~2° apart by longitude but in **different signs**, so classically **not** a yuti (they aspect via sign, see §3). The engine must decide by sign membership first, longitude gap second. (2) Rāhu/Ketu (chāyā grahas, nodes) count in yuti and yoga logic but are **exempt** from combustion and planetary war.

---

## 3. Graha Drishti (ග්‍රහ දෘෂ්ටි) — aspects

Vedic aspects are **whole-sign and direction-specific**, not orb-based cones like Western astrology. A planet "sees" (*drishti*) the **entire destination sign** and everything in it ([Jagannath Hora](https://jagannathhora.com/aspects-vedic-astrology/); [astronidan](https://astronidan.com/blog/complete-guide-about-planetary-aspects/)).

### 3.1 Universal aspect

**Every graha aspects the 7th house/sign from itself, at full strength (100%).** This is the *sapta* (7th) drishti and applies to all nine grahas including Rāhu/Ketu ([Jagannath Hora](https://jagannathhora.com/aspects-vedic-astrology/)).

### 3.2 Special full aspects (the app's core aspect table)

Three grahas cast **additional special aspects**, each also counted at full strength:

| Graha | Special full aspects (houses from itself) | All aspects | Mnemonic |
|---|---|---|---|
| **Mars** (Kuja / Angāraka, කුජ) | **4th, 8th** (+ universal 7th) | **4 · 7 · 8** | Aggression forward & the hidden 8th |
| **Jupiter** (Guru / Brihaspati, ගුරු) | **5th, 9th** (+ universal 7th) | **5 · 7 · 9** | The trine (dharma/fortune) aspects |
| **Saturn** (Shani / Śani, ශනි) | **3rd, 10th** (+ universal 7th) | **3 · 7 · 10** | Effort (3) & karma/career (10) |

([Jagannath Hora](https://jagannathhora.com/aspects-vedic-astrology/); [astronidan](https://astronidan.com/blog/complete-guide-about-planetary-aspects/); [barbarapijan](https://barbarapijan.com/bpa/Graha/graha_drishti.htm)). Sun, Moon, Mercury, Venus, Rāhu and Ketu cast **only** the 7th aspect.

**Reciprocity worth flagging for the ranker:** Mars's 4th and 8th are *not* symmetric, so two planets can aspect each other with unequal "special" weight; Jupiter's 5th/9th pairs cleanly (5th one way, 9th the other) so Jupiter↔Jupiter or Jupiter↔a trine partner is mutually strong; Saturn's 3rd/10th likewise pair. Full-strength mutual aspect between two chart lords is a Rāja-yoga trigger (§7).

### 3.3 Aspect *strength* gradation (BPHS Sapta-drishti, optional refinement)

BPHS also grades **partial** aspects by distance (¼, ½, ¾, full). Many Sri Lankan/traditional astrologers ignore this and use only the full special aspects above; some engines implement it. Summary (houses counted from the aspecting planet):

| Distance (houses) | 3 & 10 | 5 & 9 | 4 & 8 | 7 |
|---|---|---|---|---|
| Aspect quantum | ¼ (25%) | ½ (50%) | ¾ (75%) | full (100%) |

This is why Saturn's *special* 3rd/10th and Mars's *special* 4th/8th are "promoted" to full for those planets even though the generic quantum would be ¼ or ¾ ([astrosutras](https://astrosutras.in/index.php/2025/02/27/aspects-of-planets-and-rashis-in-vedic-astrology/)). **Flag:** this ¼/½/¾ scheme is a real BPHS rule but is applied inconsistently in practice — treat as optional, default to full-aspects-only.

### 3.4 Rāshi drishti (sign aspect) — Jaimini, keep separate

A distinct **Jaimini** system where signs (not planets) aspect by mode (movable/fixed/dual). Not used in mainstream Sri Lankan Parāśari chart reading; **do not mix** with graha drishti in the same weighting. Noted only so the engine doesn't conflate the two ([astrosight](https://astrosight.ai/planets/graha-drishti-vs-rashi-drishti)).

---

## 4. Astangata (අස්තංගත) — combustion

**Definition.** *Astangata* (*asta* = "setting" + *gata* = "gone") = a graha too close to the **Sun (Sūrya / Ravi, රවි)** by longitude, its light "burned up" and its significations weakened ([srigaruda / Visti Larsen](https://srigaruda.com/wp-content/uploads/2008/08/astangata-asta.pdf); [paraashara](https://paraashara.wordpress.com/2025/06/15/understanding-planetary-combustion-in-vedic-astrology/)). The Sun itself is never combust; Rāhu/Ketu do not combust.

### 4.1 Combustion orbs (classical) — the app's combustion table

Degrees are measured as **absolute longitudinal separation from the Sun** (either side):

| Graha | Direct (mārgī) | Retrograde (vakrī) | Sinhala/Skt |
|---|---|---|---|
| **Moon** (Chandra) | **12°** | — | Chandra, චන්ද්‍ර |
| **Mars** (Mangala/Kuja) | **17°** | 17° | Kuja, කුජ |
| **Mercury** (Budha) | **14°** | **12°** | Budha, බුධ |
| **Jupiter** (Guru) | **11°** | 11° | Guru, ගුරු |
| **Venus** (Shukra) | **10°** | **8°** | Śukra, ශුක්‍ර |
| **Saturn** (Shani) | **15°** | 15° | Śani, ශනි |

Direct-motion values match across the common sources ([vedicka](https://vedicka.com/planetary-combustion-vedic/); [barbarapijan](https://barbarapijan.com/bpa/Graha/graha_combust_moudhya.htm)). The **retrograde reductions (Mercury 12°, Venus 8°)** are the classical Sūrya-Siddhānta / BPHS refinement (a retrograde planet, moving toward the Sun's rays differently, combusts within a tighter arc).

> **Uncertainty flag (combustion orbs).** These are the *most widely cited* values, but classical texts and schools disagree on exact figures (some give Mars 17°/Venus 10° with **no** retrograde adjustment; some KP/Western-influenced tables use a flat 8°–8.5° "under the beams"). Treat the table above as the **default**, make the orbs **configurable**, and cite the school. The Visti Larsen *Astangata* PDF is the authoritative deep source but did not machine-extract cleanly here — worth a manual read before hard-coding.

### 4.2 Cazimi (heart of the Sun) — the inversion

A planet within **≈16′–17′ of arc (≈0.28°)** of the Sun is *cazimi* — classically **not** burned but "in the King's chamber," fortified rather than weakened ([kiraryberg](https://www.kiraryberg.com/blog/cazimi-and-combustion); [astro.com](https://www.astro.com/astrology/ivccn_article180927_e.htm)). Cazimi is a **Western/Hellenistic** concept; classical Jyotisha has **no exact equivalent**, but many modern Vedic astrologers adopt it as "a very powerful conjunction" for benefics ([appliedvedicastrology](https://www.appliedvedicastrology.com/2021/01/23/saturn-conjunct-the-sun-the-odd-case-of-cazimi-jan-23rd/)).

**Ranker implication:** a sub-arcminute Sun conjunction is *simultaneously* extremely rare **and** doctrinally ambiguous (combust vs. cazimi). Flag it as a special high-rarity, high-note case rather than silently scoring it as "weak/combust."

---

## 5. Graha Yuddha (ග්‍රහ යුද්ධ) — planetary war

**Definition.** When two **tārā grahas** (the five star-planets: Mercury, Venus, Mars, Jupiter, Saturn) come within **~1° of each other** in longitude, they are in *graha yuddha* — "planetary war." **Sun, Moon, Rāhu and Ketu never participate** ([edithhathaway](https://edithhathaway.com/graha-yuddha-testing-the-parameters-of-astrology-and-astronomy/); [planetarypositions](https://planetarypositions.com/yoga/2014/10/30/conjunction-planets-grah-yudh/)).

### 5.1 The orb

**Within 1° of arc** (same or adjacent sign), per Edith Hathaway's reading of the classics ([edithhathaway](https://edithhathaway.com/graha-yuddha-testing-the-parameters-of-astrology-and-astronomy/)). Some strict traditions require them **within the same degree**; the ~1° figure is the workable engine default. (Note the overlap with graha yuddha and a very tight yuti — a <1° yuti of two tārā grahas *is* a war.)

### 5.2 Winner (vijetā) vs. loser — precedence

Determined in **descending priority** ([edithhathaway](https://edithhathaway.com/graha-yuddha-testing-the-parameters-of-astrology-and-astronomy/); [astrology-videos / Ernst Wilhelm](https://astrology-videos.com/CourseMaterials/PlanetaryWar.pdf)):

1. **Size / apparent influence** of the planet
2. **Effulgence / brightness** (magnitude)
3. **Speed** of orbital (apparent) motion
4. **Northerly position** — the planet further **north** (by declination/latitude) wins

A simpler folk rule some texts use: **lower longitude degree = winner** ([wantastro](https://wantastro.blogspot.com/2015/01/graha-yuddha-planetary-war-in-astrology.html)). These can disagree — **flag which rule the engine uses.**

> **Mars exception.** Mars is *generally the loser* in graha yuddha even when it is more northerly, bigger, or temporarily faster ([edithhathaway](https://edithhathaway.com/graha-yuddha-testing-the-parameters-of-astrology-and-astronomy/)). Hard-code Mars as the default loser unless overridden.

**Effect:** the winner's significations dominate and strengthen; the loser is suppressed/weakened for its houses and karakas.

### 5.3 Varāhamihira's four types (Brihat Samhitā)

A finer astronomical taxonomy of the "war," by how the discs interact ([edithhathaway](https://edithhathaway.com/graha-yuddha-testing-the-parameters-of-astrology-and-astronomy/)):

| Type | Sanskrit | Meaning |
|---|---|---|
| **Bheda** | भेद | Occultation — nearer planet fully obstructs the farther |
| **Ullekha** | उल्लेख | Grazing — the two discs' rims graze |
| **Amśumardana** | अंशुमर्दन | Clashing of rays — rays of the two appear to collide |
| **Apasavya** | अपसव्य | Passing southward / to the left |

For the app, **Bheda** (true occultation, discs overlapping) is the astronomically rarest and most literal "war" — a natural top-tier rarity flag.

---

## 6. What makes a configuration significant vs. merely visually close

Central design principle for the ranker. **Astrological significance ≠ visual/telescopic closeness**, and the two must be scored on different axes:

- **Sign membership over longitude gap.** Two planets 2° apart across a sign cusp are *not* a yuti (§2 edge case); two planets 20° apart in the same sign *are*. Classical yoga logic is **sign-based**, so the primary significance test is combinatorial (which grahas, which signs/houses, which lordships), not angular.
- **Dignity gates the payload.** The *same* Sun–Mercury conjunction is a prized **Budha-Āditya** or a "paper yoga" of combust Mercury depending on dignity and orb (§8.3). Rarity of the *geometry* and strength of the *result* are independent — track both.
- **Lordship makes a Rāja-yoga.** A conjunction of two random planets is minor; a conjunction of the **kendra lord and trikoṇa lord** is a Rāja-yoga (§7). Significance depends on *whose* planets meet in *whose* houses, from the specific ascendant.
- **Visual rarity is its own axis (mundane).** A Jupiter–Saturn great conjunction at 6′ separation (§9) is astronomically spectacular and historically weighted, but astrologically it is "just" a Guru–Śani yuti in one sign — potent, not unique. The engine should surface *both* "how astronomically rare" and "how astrologically loaded."

---

## 7. Rāja yogas & Dhana yogas (kendra–trikoṇa combinations)

**Rāja yoga** ("royal union") = the most prized class: a relationship between a **kendra lord** (owner of the 1/4/7/10 houses) and a **trikoṇa lord** (owner of 1/5/9 houses) via **conjunction, mutual aspect, or sign exchange (parivartana)** ([ishvaram](https://ishvaram.com/yoga/raja-yoga/); [Wikipedia](https://en.wikipedia.org/wiki/Raja_yoga_(Hindu_astrology))).

| Formation | Strength | Notes |
|---|---|---|
| **Conjunction** (same sign) | Strongest / most direct | Both lords in one house |
| **Mutual aspect** | Strong | Especially via full special aspects (§3.2) |
| **Parivartana** (exchange) | Strong, "locked" | Each lord in the other's sign |

**Dhana yoga** (wealth) is the analogous combination involving the *wealth* houses (2, 11, and 5/9 as support), e.g. the 2nd and 11th lords linked. It is a cousin of Rāja yoga; the app can treat both as "lord-linkage yogas" keyed off the ascendant. Because Rāja/Dhana yogas are **ascendant-dependent**, they are *not* purely positional and require full-chart lordship logic — distinct from the positional yogas in §8–§10.

---

## 8. The classical conjunction/position yogas

These are the "named" yogas most relevant to a rarity ranker because most are **positional** (checkable from planet positions + ascendant/Moon, without deep lordship webs).

### 8.1 Pancha Mahāpuruṣa Yogas (පංච මහාපුරුෂ යෝග) — the "five great person" yogas

Formed when **one of the five tārā grahas is in its own sign or exaltation AND sits in a kendra (1/4/7/10) from the Lagna** ([indastro](https://www.indastro.com/learn-astrology/yoga-dasa/pancha-maha-purush-yoga.html); [cosmicinsights](https://blog.cosmicinsights.net/pancha-mahapurusha-yogas/)):

| Yoga | Planet | Qualifying signs (own / exalted) | Theme |
|---|---|---|---|
| **Ruchaka** (රුචක) | Mars | Aries, Scorpio (own) · Capricorn (exalt) | Warrior, courage, command |
| **Bhadra** (භද්‍ර) | Mercury | Gemini (own) · Virgo (own + exalt) | Intellect, eloquence, commerce |
| **Haṃsa** (හංස) | Jupiter | Sagittarius, Pisces (own) · Cancer (exalt) | Wisdom, virtue, spirituality |
| **Mālavya** (මාලව්‍ය) | Venus | Taurus, Libra (own) · Pisces (exalt) | Beauty, luxury, refinement |
| **Śaśa** (ශශ) | Saturn | Capricorn, Aquarius (own) · Libra (exalt) | Discipline, authority, endurance |

Kendra placement supplies *kendra-bala* (angular strength) and own/exaltation supplies *sthāna-bala* (positional strength); both together make the yoga ([panchangbodh](https://panchangbodh.com/panch-mahapurusha-yoga); [saketbhatia](https://saketbhatia.com/panch-mahapursha-yoga-kundli-impact/)). **Some traditions also allow the kendra to be counted from the Moon**, not just the Lagna — flag as a configurable variant.

### 8.2 Gaja Kesari Yoga (ගජ කේසරී) — "elephant–lion"

**Jupiter in a kendra (1/4/7/10) from the Moon**, ideally unafflicted ([indastro](https://www.indastro.com/yoga-dasa/yogas-moon.html); [astroshastra](https://www.astroshastra.com/articles/gajakesriyogas2.php)). Note: this is a **kendra relationship**, so it includes but is broader than a Moon–Jupiter conjunction (conjunction = 1st from Moon). Confers intelligence, wealth, fame, standing. Moon-anchored → fits the Sri Lankan lunar-first frame.

### 8.3 Budha-Āditya / Nipuṇa Yoga (බුධ ආදිත්‍ය) — Sun + Mercury

**Sun and Mercury conjunct** (same sign) ([panchangbodh](https://panchangbodh.com/budh-aditya-yoga); [indastro](https://www.indastro.com/learn-astrology/yoga-dasa/budh-aditya-yoga.html)). Confers sharp intellect, communication, success.

> **Major caveat / flag.** Mercury is *never more than ~28° from the Sun*, so Sun–Mercury same-sign conjunction is **common, not rare**, and Mercury is very often **combust** (within 14°, §4). Schools split: one camp says combustion makes it a "paper yoga" (suppressed intellect); another says the yoga forms regardless of combustion ([indiadivine](https://www.indiadivine.org/content/topic/1216909-budh-aditya-and-nipuna-yoga-astrological-mag/); [Quora](https://www.quora.com/Can-the-combusted-mercury-with-the-Sun-form-Budhadiya-yoga)). Some texts distinguish **Budha-Āditya** (Mercury within ~12°, potent) from the weaker **Nipuṇa** (wider). **The ranker should down-weight Budha-Āditya for combustion and treat its bare occurrence as low-rarity.**

### 8.4 Chandra-Maṅgala Yoga (චන්ද්‍ර මංගල) — Moon + Mars

**Moon conjunct Mars** (some allow mutual aspect) ([indastro](https://www.indastro.com/yoga-dasa/yogas-moon.html)). Classically a **wealth/income** yoga, but result quality depends on both being well-disposed. Moon-anchored → SL-relevant.

---

## 9. Kemadruma Yoga & Neecha Bhanga Rāja Yoga

### 9.1 Kemadruma (කේමද්‍රැම) — lunar isolation (a *bad* yoga)

Formed when **no planet occupies the 2nd or 12th house from the Moon** (excluding Sun, Rāhu, Ketu), and the Moon has no conjunction/support — the Moon stands "alone" ([ishvaram](https://ishvaram.com/yoga/kemadruma/); [turia](https://turia.app/article/kemdrum-yog-kemadruma-yoga-meaning-effects-cancellation-rules-remedies/)). Signifies loneliness, instability, financial struggle.

**Kemadruma Bhaṅga (cancellation)** — has *unusually many* cancellations, so **uncancelled Kemadruma is genuinely rare** (one source estimates ~3–4% of charts) ([turia](https://turia.app/article/kemdrum-yog-kemadruma-yoga-meaning-effects-cancellation-rules-remedies/)). Cancelled by any of:

- Moon itself in a **kendra from the Lagna** (1/4/7/10)
- Any of the five tārā grahas in a **kendra from the Moon**
- Strong benefic (Jupiter/Venus) **aspecting** the Moon
- Moon in Taurus or Cancer (own/exalt), significantly weakens it

Because "true" (uncancelled) Kemadruma is rare, it is a **legitimate rarity target** for the app — but the engine must run the full bhaṅga check, not just the bare 2nd/12th-empty test, or it will massively over-report.

### 9.2 Neecha Bhaṅga Rāja Yoga (නීච භංග රාජ යෝග) — cancelled debilitation → power

A **debilitated (neecha) planet** whose debilitation is *cancelled (bhaṅga)*, converting misfortune into Rāja-yoga-like strength ([ishvaram](https://ishvaram.com/yoga/neecha-bhanga-raja-yoga/); [sarvatobhadra](https://www.sarvatobhadra.com/neecha-bhanga-cancellation-debility/)). Cancellation occurs when **any** of these hold:

| # | Cancellation condition |
|---|---|
| 1 | The **lord of the debilitation sign** is in a kendra from the Lagna or the Moon |
| 2 | The **lord of the planet's exaltation sign** is in a kendra from the Lagna/Moon |
| 3 | The debilitated planet is **conjunct its exaltation lord** (or its dispositor) |
| 4 | The debilitated planet is **aspected by its dispositor** (sign lord) |
| 5 | The debilitated planet's **dispositor is itself exalted**, or two mutually-debilitated planets aspect each other |

Effect typically **dormant until the dasha/bhukti** of the debilitated planet or its dispositor ([ishvaram](https://ishvaram.com/yoga/neecha-bhanga-raja-yoga/)). **Flag:** the exact qualifying list varies by text (Phaladīpikā vs. BPHS) — make conditions configurable and cite the school; do not claim a single canonical list.

---

## 10. Notable / rare mundane events

These are sky-wide events (not birth-chart-relative), and are the clearest "how rare is this?" targets.

### 10.1 Jupiter–Saturn "great conjunction" (Guru–Śani yuti)

The slowest classical pair, so their meeting is the benchmark rare conjunction ([Wikipedia: Great conjunction](https://en.wikipedia.org/wiki/Great_conjunction); [NASA](https://www.nasa.gov/solar-system/the-great-conjunction-of-jupiter-and-saturn/)):

| Quantity | Value |
|---|---|
| Mean synodic period | **≈ 19.859 Julian years** (7253.46 days); commonly quoted **~19.6 yr** average |
| Recent event | **2020-12-21**, ~6.1′ separation — closest since 1623 |
| Next | **2040-11-04**, ~72.8′ separation |
| ~60-year cycle | Every **3rd** conjunction returns near the same zodiac longitude |
| Trigon (element) shift | Series moves to the next element every **~200–240 yr** |
| Full zodiacal cycle | Returns to the original trigon after **~800–960 yr** |
| Triple conjunction (zigzag) | Occurs occasionally near opposition; last **1980–81**, next **2238–39** |

**Sub-10′ separations since 1200** (the astronomically spectacular ones):

| Year | Min separation |
|---|---|
| 1226 | **2.1′** |
| 1563 | 6.8′ |
| 1623 | 5.2′ |
| 2020 | 6.1′ |
| 2080 | 6.0′ |

Only ~5 such tight events in 800+ years ([Wikipedia](https://en.wikipedia.org/wiki/Great_conjunction); [timeanddate](https://www.timeanddate.com/astronomy/planets/great-conjunction)). **Astrological caveat (per §6):** astronomically once-in-centuries, but astrologically it is a Jupiter–Saturn yuti in one sign — score the *visual* rarity and the *astrological* payload separately.

### 10.2 Stelliums (multi-planet clusters)

**Stellium** = **3+ planets in one sign** (or house). Not exotic — roughly **20–30% of natal charts** have one, because slow outer planets travel together ([cosmicguideai](https://www.cosmicguideai.com/learn/what-is-a-stellium/)). Rarity scales sharply with planet **count** and with including **fast** bodies:

- 3 planets same sign: common
- 4 planets same sign: uncommon
- 5+ classical planets same sign: rare
- 6–7 classical planets same sign: very rare (a "grand alignment"-class event)

The engine's rarity should be roughly **monotonic in the number of grahas sharing a sign**, with a steep premium once fast planets (Sun/Moon/Mercury/Venus) are forced into the same 30° as the slow ones. **Flag:** no clean closed-form frequency for 5/6/7-planet sidereal stelliums was found in sources — derive it numerically from an ephemeris sweep rather than citing a folk number.

### 10.3 Grand alignments

Popular "grand alignment" (many naked-eye planets in one stretch of sky) events are visual/loose and **not** the same as a tight one-sign stellium. Treat them as a distinct, looser category; the tight one-sign stellium is the astrologically stronger, rarer object.

---

## 11. Sri Lankan (Sinhala Jyotisha / nekath) practice — what differs

| Layer | Pan-Indian Jyotisha | Sri Lankan practice |
|---|---|---|
| **Aspect / combustion / yoga doctrine** | BPHS Parāśari (this whole note) | **Same** — inherited essentially unchanged |
| **Ayanāṃśa** | Lahiri national standard (India) | **Lahiri / Chitrapaksha** ([lankawisdom](https://lankawisdom.com/astrology.html)) — see §1 uncertainty flag on whether older Sinhala almanacs used a slightly divergent siddhāntic value |
| **Primary anchor** | Often Lagna/Sun | **Moon sign + nakshatra** foreground ([lankawisdom](https://lankawisdom.com/astrology.html)) |
| **Almanac** | Panchānga | **Litha (ලිත)** — the sidereal Sinhala almanac / *Panchānga Litha* of five factors ([amazinglanka](https://amazinglanka.com/wp/litha/); [lakpura](https://lakpura.com/pages/palapala-litha)) |
| **Timing** | Muhūrta | **Nekath (නැකත්)** — auspicious timing; birth stars grouped **Manuṣya / Rākṣasa / Deva** ([nexttravelsrilanka](https://nexttravelsrilanka.com/sri-lankan-astrology/)) |
| **Marriage matching** | Ashtakūta (8) / Dashakūta | **20 Porondam (පොරොන්දම්)**, incl. **Graha Porondam** and **Nakshatra/Rāsi Porondam** ([kendra.lk](https://kendra.lk/horoscopes-matching/)) |

**Takeaway for the app:** the *rarity math* (conjunction/aspect/combustion/war/yoga detection) is the shared Parāśari system and can be built once. The *Sri Lankan skin* is the Lahiri frame, Moon-first presentation, Litha almanac vocabulary, and nekath/porondam framing. Use authentic Sinhala labels (graha ග්‍රහ, yuti යුති, nekath නැකත්, kendraya කේන්ද්‍රය, litha ලිත, porondam පොරොන්දම්) in the UI, but do **not** invent a divergent aspect/yoga doctrine — none exists.

> **Uncertainty flag (SL ayanāṃśa history).** Sources consistently say modern Sri Lanka uses Lahiri, but a couple of traditional-almanac references were vague about whether historical Sinhala *Litha* makers used their own siddhāntic ayanāṃśa. Verify against a primary Sri Lankan almanac before asserting perfect Lahiri identity for pre-modern dates.

---

## 12. Quick reference — engine cheat-sheet

| Test | Rule | Default orb / condition |
|---|---|---|
| Yuti (conjunction) | Same sign | + degree orb ≈8° as intensity |
| Universal aspect | 7th sign from planet | All 9 grahas, full |
| Mars special | 4th, 8th (+7th) | Full |
| Jupiter special | 5th, 9th (+7th) | Full |
| Saturn special | 3rd, 10th (+7th) | Full |
| Combustion (astangata) | Longitude gap from Sun | Moon 12 · Mars 17 · Merc 14/12R · Jup 11 · Ven 10/8R · Sat 15 |
| Cazimi | Longitude gap from Sun | ≈16′–17′ (0.28°) |
| Graha yuddha | Two tārā grahas' gap | **≤ ~1°**; Mars = default loser |
| Pancha Mahāpuruṣa | Tārā graha own/exalt in kendra from Lagna | 5 named yogas |
| Gaja Kesari | Jupiter in kendra from Moon | — |
| Great conjunction | Jup–Sat yuti | mean 19.859 yr |

---

## 13. Open questions / uncertainties (carry forward)

1. **Combustion orbs** vary by school; retrograde reductions (Merc 12°, Ven 8°) are classical but not universal. Make configurable; read the Visti Larsen *Astangata* PDF for the authoritative Sūrya-Siddhānta figures.
2. **Graha yuddha winner rule** — "north/bright/big/fast" precedence vs. "lower-degree-wins" folk rule can disagree; pick and document one; hard-code Mars-loses.
3. **BPHS ¼/½/¾ partial aspects** — real but inconsistently used; default to full-aspects-only, expose as option.
4. **Neecha Bhaṅga** qualifying list differs Phaladīpikā vs. BPHS — no single canonical set.
5. **Ayanāṃśa exact values** — the scraped Jagannath Hora monthly table looked internally inconsistent; use Swiss Ephemeris `SE_SIDM_LAHIRI` at runtime; defer exact values to the dedicated ayanamsa note.
6. **Multi-planet (5/6/7) stellium frequencies** — no reliable closed-form figure found; compute numerically from an ephemeris sweep.
7. **Pre-modern Sri Lankan almanac ayanāṃśa** — confirm it was truly Lahiri-identical vs. a local siddhāntic value.
8. **Budha-Āditya combustion** — doctrinal split; app should down-weight for combustion and treat bare occurrence as low-rarity.

---

## Sources

- [Wikipedia — Great conjunction](https://en.wikipedia.org/wiki/Great_conjunction)
- [Wikipedia — Ayanāṃśa](https://en.wikipedia.org/wiki/Ayan%C4%81%E1%B9%83%C5%9Ba)
- [Wikipedia — Raja yoga (Hindu astrology)](https://en.wikipedia.org/wiki/Raja_yoga_(Hindu_astrology))
- [NASA — The Great Conjunction of Jupiter and Saturn](https://www.nasa.gov/solar-system/the-great-conjunction-of-jupiter-and-saturn/)
- [timeanddate — Saturn–Jupiter Great Conjunction 2020](https://www.timeanddate.com/astronomy/planets/great-conjunction)
- [Jagannath Hora — Aspects in Vedic Astrology](https://jagannathhora.com/aspects-vedic-astrology/)
- [Jagannath Hora — Lahiri Ayanamsa value](https://jagannathhora.com/lahiri-ayanamsa-value/)
- [AstroNidan — Complete Guide to Planetary Aspects](https://astronidan.com/blog/complete-guide-about-planetary-aspects/)
- [BP Lama (barbarapijan) — Graha Drishti](https://barbarapijan.com/bpa/Graha/graha_drishti.htm)
- [BP Lama (barbarapijan) — Combust/Moudhya/Asta](https://barbarapijan.com/bpa/Graha/graha_combust_moudhya.htm)
- [astrosutras — Aspects of Planets and Rashis](https://astrosutras.in/index.php/2025/02/27/aspects-of-planets-and-rashis-in-vedic-astrology/)
- [AstroSight — Graha Drishti vs Rashi Drishti](https://astrosight.ai/planets/graha-drishti-vs-rashi-drishti)
- [vedicka — Planetary Conjunctions](https://vedicka.com/planetary-conjunctions-vedic/)
- [vedicka — Planetary Combustion](https://vedicka.com/planetary-combustion-vedic/)
- [Visti Larsen / Sri Garuda — Astangata (PDF)](https://srigaruda.com/wp-content/uploads/2008/08/astangata-asta.pdf)
- [Paraashara — Understanding Planetary Combustion](https://paraashara.wordpress.com/2025/06/15/understanding-planetary-combustion-in-vedic-astrology/)
- [planetarypositions — Conjunctions and Grah-Yudh](https://planetarypositions.com/yoga/2014/10/30/conjunction-planets-grah-yudh/)
- [Edith Hathaway — Graha Yuddha: Testing the Parameters](https://edithhathaway.com/graha-yuddha-testing-the-parameters-of-astrology-and-astronomy/)
- [Ernst Wilhelm — Planetary War (PDF)](https://astrology-videos.com/CourseMaterials/PlanetaryWar.pdf)
- [wantastro — Graha Yuddha](https://wantastro.blogspot.com/2015/01/graha-yuddha-planetary-war-in-astrology.html)
- [Kira Ryberg — Cazimi and Combustion](https://www.kiraryberg.com/blog/cazimi-and-combustion)
- [astro.com — In the Heart of the Sun](https://www.astro.com/astrology/ivccn_article180927_e.htm)
- [Applied Vedic Astrology — Cazimi (Saturn conjunct Sun)](https://www.appliedvedicastrology.com/2021/01/23/saturn-conjunct-the-sun-the-odd-case-of-cazimi-jan-23rd/)
- [indastro — Pancha Maha Purush Yoga](https://www.indastro.com/learn-astrology/yoga-dasa/pancha-maha-purush-yoga.html)
- [indastro — Yogas of the Moon](https://www.indastro.com/yoga-dasa/yogas-moon.html)
- [indastro — Budh Aditya Yoga](https://www.indastro.com/learn-astrology/yoga-dasa/budh-aditya-yoga.html)
- [Cosmic Insights — Pancha Mahapurusha Yogas](https://blog.cosmicinsights.net/pancha-mahapurusha-yogas/)
- [PanchangBodh — Panch Mahapurusha Yoga](https://panchangbodh.com/panch-mahapurusha-yoga)
- [PanchangBodh — Budh Aditya Yoga](https://panchangbodh.com/budh-aditya-yoga)
- [saketbhatia — Panch Mahapurusha Yoga impact](https://saketbhatia.com/panch-mahapursha-yoga-kundli-impact/)
- [astroshastra — Gaja Kesari Yoga](https://www.astroshastra.com/articles/gajakesriyogas2.php)
- [IndiaDivine — Budh Aditya and Nipuna Yoga](https://www.indiadivine.org/content/topic/1216909-budh-aditya-and-nipuna-yoga-astrological-mag/)
- [ishvaram — Raja Yoga](https://ishvaram.com/yoga/raja-yoga/)
- [ishvaram — Neecha Bhanga Raja Yoga](https://ishvaram.com/yoga/neecha-bhanga-raja-yoga/)
- [ishvaram — Kemadruma Yoga](https://ishvaram.com/yoga/kemadruma/)
- [sarvatobhadra — Neecha Bhanga cancellation](https://www.sarvatobhadra.com/neecha-bhanga-cancellation-debility/)
- [turia — Kemadruma Yoga cancellation rules](https://turia.app/article/kemdrum-yog-kemadruma-yoga-meaning-effects-cancellation-rules-remedies/)
- [amitkumarjha — Powerful Planetary Conjunctions](https://www.amitkumarjha.com/blog/astrology/Powerful-Planetary-Conjunctions-Yogas-Effects-Remedies-and-Vedic-Secrets-38)
- [cosmicguideai — What is a Stellium](https://www.cosmicguideai.com/learn/what-is-a-stellium/)
- **Sri Lanka:** [lankawisdom — Sinhala Horoscope Reading](https://lankawisdom.com/astrology.html) · [kendra.lk — Porondam matching](https://kendra.lk/horoscopes-matching/) · [amazinglanka — Litha](https://amazinglanka.com/wp/litha/) · [lakpura — Palapala Litha](https://lakpura.com/pages/palapala-litha) · [nexttravelsrilanka — Sri Lankan Astrology](https://nexttravelsrilanka.com/sri-lankan-astrology/)

---

## Verification (independent check)

Adversarial fact-check performed 2026-07-04 against authoritative sources. The note's app-critical numerics are **overwhelmingly accurate**; one value is mildly low but already flagged as uncertain in the body. Details:

**CONFIRMED (verified against independent sources):**

- **Jupiter–Saturn great conjunction (§10.1, §12).** All figures confirmed against [Wikipedia — Great conjunction](https://en.wikipedia.org/wiki/Great_conjunction): mean synodic period **19.859 Julian years ≈ 7,253.46 days**; 2020 event **2020-12-21, 6.1′** separation; next **2040-11-04**; every 3rd conjunction returns near the same longitude after ~60 yr; trigon/element shift ~220 yr (note's "~200–240 yr" brackets this); return to original trigon ~800–900 yr (medieval sources cite 960 yr — note's "~800–960 yr" is consistent); triple conjunction last **1980–81**, next **2238–39**. The sub-10′ table is exact: **1226 = 2.1′, 1563 = 6.8′, 1623 = 5.2′, 2020 = 6.1′, 2080 = 6.0′**. The "closest since 1623" framing is correct (1226 at 2.1′ is closer but predates 1623; 1623 at 5.2′ was too near the Sun to observe).
- **Combustion orbs (§4.1, §12).** Confirmed: Moon 12°, Mars 17°, Mercury 14° direct / **12° retrograde**, Jupiter 11°, Venus 10° direct / **8° retrograde**, Saturn 15°. The retrograde reductions for Mercury and Venus are corroborated. Sources agree these are the *standard* values while noting schools vary — matching the note's own uncertainty flag.
- **Vedic special aspects (§3.2, §12).** Confirmed: every graha aspects the 7th at full strength; **Mars 4·7·8, Jupiter 5·7·9, Saturn 3·7·10**; Sun/Moon/Mercury/Venus/Rāhu/Ketu cast only the 7th. (Sources render the generic partial-aspect quantum slightly differently — e.g. some list Saturn's 3rd/10th at 75% rather than the note's ¼ scheme — which is exactly the "applied inconsistently in practice" caveat the note already raises in §3.3.)
- **Exaltation signs / Pancha Mahāpuruṣa (§8.1).** Confirmed: Mars→Capricorn, Mercury→Virgo (also its own sign), Jupiter→Cancer, Venus→Pisces, Saturn→Libra; and the yoga mapping Ruchaka=Mars, Bhadra=Mercury, Haṃsa=Jupiter, Mālavya=Venus, Śaśa=Saturn.
- **Lahiri ayanāṃśa J2000 (§1).** Confirmed: **23°51′11″ (≈23.85°)** per N.C. Lahiri, adopted as India's national standard; Spica/Chitrā fixed near 180°. Precession rate ~50.3″/yr is standard.

**MINOR (already flagged in body):**

- **Lahiri ayanāṃśa ~2020 value (§1 table, "≈24°06′").** A precise computation from the confirmed J2000 base gives 23°51′11″ + 20 yr × ~50.29″ ≈ **24°08′**, so the table's "≈24°06′" is roughly 2′ low. This is immaterial and the note *already* flags the source scrape as garbled and instructs using Swiss Ephemeris `SE_SIDM_LAHIRI` at runtime, deferring exact values to the dedicated ayanamsa note. No action needed here.

**UNVERIFIABLE / not independently closeable:** graha yuddha winner-precedence rules and the Mars-always-loses convention (doctrinal, source-dependent — note already flags); Neecha Bhaṅga qualifying list (varies Phaladīpikā vs BPHS — note flags); multi-planet stellium frequencies (note correctly says derive numerically); pre-modern Sri Lankan almanac ayanāṃśa identity (note flags for primary-source check).

**Verdict:** No body correction required. Every app-critical numeric (orbs, aspect houses, exaltations, synodic period, conjunction dates/separations) is confirmed. Sources: [Wikipedia — Great conjunction](https://en.wikipedia.org/wiki/Great_conjunction); [Jagannath Hora — Aspects](https://jagannathhora.com/aspects-vedic-astrology/); [Paraashara — Combustion](https://paraashara.wordpress.com/2025/06/15/understanding-planetary-combustion-in-vedic-astrology/); [Wikipedia — Exaltation (astrology)](https://en.wikipedia.org/wiki/Exaltation_(astrology)); [Astrodienst — Ayanamsha](https://www.astro.com/astrowiki/en/Ayanamsha).
