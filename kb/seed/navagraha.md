# Navagraha — the nine grahas

The **navagraha** (Sanskrit *nava* = nine, *graha* = "seizer / grasper"; Sinhala **නවග්‍රහයෝ / grahayo**, glossed locally as "attracting objects") are the nine moving points of sidereal Jyotisha: the two luminaries (Sun, Moon), the five *tārā-graha* ("star planets" Mars, Mercury, Jupiter, Venus, Saturn), and the two *chāyā-graha* ("shadow planets" Rāhu, Ketu — the lunar nodes). By the 8th–9th century CE Rāhu and Ketu were absorbed as full members of the set ([Navagraha, Wikipedia](https://en.wikipedia.org/wiki/Navagraha)).

This note is the seed reference for **Star Math Mansplained**, which computes **sidereal** positions with the **Lahiri (Chitrapaksha) ayanamsa** and ranks conjunction rarity for **Sri Lankan (Sinhala) Jyotisha / nekath** practice. Where a number feeds the app's math it is marked **APP-CRITICAL**.

> **Framing note.** The graha *framework* below (dignities, degrees, karakas, friendships) is pan-Indian Parāśari Jyotisha, which Sri Lankan astrology inherits wholesale. What is distinctly **Sri Lankan** is the Sinhala nomenclature, the *Litha* (national almanac), *nekath* (electional timing) culture, and heavy emphasis on Senasuru (Saturn) periods. Sri-Lanka-specific items are flagged throughout and summarised in the last section.

---

## 1. Names — Sinhala / Sanskrit / English

Sri Lankan practice names the grahas in Sinhala, usually a Prakritised form of the Sanskrit. Several Sinhala names are attested directly by the **weekday names** (each day is named for its ruling graha), which is the strongest local evidence for the vernacular forms.

| # | English | Sanskrit | Sinhala (common) | Sinhala (alt / vernacular) | Abbrev. |
|---|---------|----------|------------------|-----------------------------|---------|
| 1 | Sun | Sūrya / Ravi | **Ravi** (රවි) | Ira / Iru (ඉර), Sūrya | Rv |
| 2 | Moon | Chandra / Soma | **Chandra** (චන්ද්‍ර) | Sandu / Sanda / Handa (සඳ) | Ch |
| 3 | Mars | Mangala / Kuja / Angāraka | **Kuja** (කුජ) | Angaharu (අඟහරු), Budahu | Ku |
| 4 | Mercury | Budha | **Budha** (බුධ) | Bada (as in *Badādā*) | Bu |
| 5 | Jupiter | Guru / Bṛhaspati | **Guru** (ගුරු) | Brahaspati (බ්‍රහස්පති) | Ju/Gu |
| 6 | Venus | Śukra | **Sikuru** (සිකුරු) | Sikura, Shukra | Si |
| 7 | Saturn | Śani | **Senasuru** (සෙනසුරු) | Shani | Sa |
| 8 | North Node | Rāhu | **Rāhu** (රාහු) | "Caput Draconis" (dragon's head) | Ra |
| 9 | South Node | Ketu | **Ketu** (කේතු) | "Cauda Draconis" (dragon's tail) | Ke |

Sinhala names Ravi, Sandu, Kuja, Budha, Guru, Sikuru, Senasuru are used by Sri Lankan practitioners ([Dr Theja, The 9 Grahas](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13); [Lanka Wisdom, Sri Lanka Astrology](https://lankawisdom.com/astrology.html)). Lanka Wisdom glosses **grahayo** as "attracting objects" and calls Rāhu/Ketu the *Caput/Cauda Draconis* (head/tail of the dragon).

### Sinhala weekday ↔ graha mapping (Sri-Lanka-specific attestation)

| Weekday (English) | Sinhala day | Ruling graha |
|-------------------|-------------|--------------|
| Sunday | **Irida** (ඉරිදා) | Ira / Ravi (Sun) |
| Monday | **Sanduda** (සඳුදා) | Sandu / Chandra (Moon) |
| Tuesday | **Angaharuwada** (අඟහරුවාදා) | Angaharu / Kuja (Mars) |
| Wednesday | **Badada** (බදාදා) | Bada / Budha (Mercury) |
| Thursday | **Brahaspatinda** (බ්‍රහස්පතින්දා) | Brahaspati / Guru (Jupiter) |
| Friday | **Sikurada** (සිකුරාදා) | Sikuru / Śukra (Venus) |
| Saturday | **Senasurada** (සෙනසුරාදා) | Senasuru / Śani (Saturn) |

The seven-day week keyed to the seven grahas entered Indian (and thence Sinhala) calendars after the 3rd century CE ([Navagraha, Wikipedia](https://en.wikipedia.org/wiki/Navagraha)). The nodes rule no weekday (they are shadow-grahas, not light-bearers).

---

## 2. Master dignity table (all nine grahas)

Signs are given in Sanskrit with Sinhala/English. Degrees are the **Vedic (Parāśari) deep-exaltation points** — see §4 for the critical Western-vs-Vedic warning.

| Graha | Own sign(s) — *svakṣetra* | Exaltation — *uccha* | Debilitation — *nīcha* | Moolatrikona — *mūlatrikoṇa* | Nature |
|-------|---------------------------|----------------------|------------------------|------------------------------|--------|
| Ravi (Sun) | Siṃha / Leo | Meṣa / Aries **10°** | Tulā / Libra **10°** | Leo 0°–20° | Malefic |
| Chandra (Moon) | Kaṭaka / Cancer | Vṛṣabha / Taurus **3°** | Vṛścika / Scorpio **3°** | Taurus 4°–30° | Benefic (waxing) / malefic (waning) |
| Kuja (Mars) | Meṣa/Aries, Vṛścika/Scorpio | Makara / Capricorn **28°** | Kaṭaka / Cancer **28°** | Aries 0°–12° | Malefic |
| Budha (Mercury) | Mithuna/Gemini, Kanyā/Virgo | Kanyā / Virgo **15°** | Mīna / Pisces **15°** | Virgo 16°–20° | Benefic (conditional) |
| Guru (Jupiter) | Dhanu/Sagittarius, Mīna/Pisces | Kaṭaka / Cancer **5°** | Makara / Capricorn **5°** | Sagittarius 0°–10° | Benefic |
| Sikuru (Venus) | Vṛṣabha/Taurus, Tulā/Libra | Mīna / Pisces **27°** | Kanyā / Virgo **27°** | Libra 0°–15° | Benefic |
| Senasuru (Saturn) | Makara/Capricorn, Kumbha/Aquarius | Tulā / Libra **20°** | Meṣa / Aries **20°** | Aquarius 0°–20° | Malefic |
| Rāhu (N. node) | — (disputed; some: Aquarius/Virgo) | Taurus / Gemini **(disputed)** | Scorpio / Sagittarius **(disputed)** | disputed | Malefic |
| Ketu (S. node) | — (disputed; some: Scorpio/Pisces) | Scorpio / Sagittarius **(disputed)** | Taurus / Gemini **(disputed)** | disputed | Malefic (spiritually benefic) |

Source for the seven-planet dignity grid and moolatrikona ranges: [planetarypositions.com — Exaltation, Debilitation & Moola-trikona chart](https://planetarypositions.com/astrological-miscellany/2010/01/01/exaltation-debilitation-and-moola-trikona-chart/); [vedicmarga — Mool Trikona signs](https://vedicmarga.com/mool-trikona-signs/); cross-checked against [Dr Theja, The 9 Grahas](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13).

---

## 3. Per-graha detail

### 3.1 Ravi — Sun (Sūrya / Ira)
- **Kāraka (significations):** ātman (soul/self), vitality, will, ego, authority, father, king/government, health, heart, right eye (males), bones, prestige ([Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13)). Sri Lankan gloss: "will power and creative power" ([Lanka Wisdom](https://lankawisdom.com/astrology.html)).
- **Nature:** cruel/malefic (*krūra*); hot, dry, sattvic; fiery element; masculine; direction East.
- **Own:** Leo. **Exalt:** 10° Aries. **Debil:** 10° Libra. **Moolatrikona:** Leo 0°–20°.
- **Motion:** never retrograde; mean ~59'08"/day (~0.9856°/day). Combusts other planets but is itself never *astangata*.

### 3.2 Chandra — Moon (Chandra / Sandu)
- **Kāraka:** manas (mind), emotions, mother, nurturing, public/masses, water, fluids, left eye (males), fertility, memory ([Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13)). Sri Lankan gloss: "feelings and mind state" ([Lanka Wisdom](https://lankawisdom.com/astrology.html)).
- **Nature:** **benefic when waxing (śukla-pakṣa), malefic when waning (kṛṣṇa-pakṣa)** — a strength (*pakṣa-bala*) rule the app should encode by lunar phase, not a fixed flag.
- **Own:** Cancer (sole ruler). **Exalt:** 3° Taurus. **Debil:** 3° Scorpio. **Moolatrikona:** Taurus 4°–30° (note: Moon's moolatrikona is *not* in its own sign — unique among grahas).
- **Motion:** never retrograde; fastest graha, mean ~13°10'35"/day (~13.176°/day), varying ~11.8°–15.4°/day.

### 3.3 Kuja — Mars (Mangala / Angaharu)
- **Kāraka:** energy, courage, aggression, siblings (esp. younger), land/property, blood, muscle, warriors, surgery, accidents ([Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13)).
- **Nature:** cruel/malefic; hot, dry, tamasic; fiery; masculine. **Special aspects (viśeṣa dṛṣṭi): 4th, 7th, 8th houses.**
- **Own:** Aries & Scorpio. **Exalt:** 28° Capricorn. **Debil:** 28° Cancer. **Moolatrikona:** Aries 0°–12°.
- **Sri-Lanka note:** Kuja-related affliction (*kuja/mangala dosha*) matters heavily in Sinhala match-making.

### 3.4 Budha — Mercury (Budha / Bada)
- **Kāraka:** intellect, speech, logic, commerce/trade, writing, mathematics, nervous system, skin, maternal uncle ([Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13)). Sri Lankan gloss: "knowledge and education" ([Lanka Wisdom](https://lankawisdom.com/astrology.html)).
- **Nature:** **conditional/mutable benefic** — benefic alone or with benefics, malefic when conjoined with malefics. Also *napuṃsaka* (neutral gender).
- **Own:** Gemini & Virgo. **Exalt:** 15° Virgo (uniquely exalted *in its own sign*). **Debil:** 15° Pisces. **Moolatrikona:** Virgo 16°–20°.
- **Motion:** never strays far from the Sun (max elongation ~28°), so it is frequently combust.

### 3.5 Guru — Jupiter (Bṛhaspati / Brahaspati)
- **Kāraka:** wisdom, dharma, guru/teacher, children, wealth, expansion, law, religion, husband (in a woman's chart), liver, fat ([Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13)). Sri Lankan gloss: "respect... religion, calmness, money" ([Lanka Wisdom](https://lankawisdom.com/astrology.html)).
- **Nature:** the **Great Benefic** (*śubha*); sattvic. **Special aspects: 5th, 7th, 9th houses.**
- **Own:** Sagittarius & Pisces. **Exalt:** 5° Cancer. **Debil:** 5° Capricorn. **Moolatrikona:** Sagittarius 0°–10°.

### 3.6 Sikuru — Venus (Śukra / Sikura)
- **Kāraka:** love, beauty, marriage, spouse (in a man's chart), luxury, art, vehicles, pleasure, semen/reproductive fluid, kidneys ([Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13)). Sri Lankan gloss: "spiritual love and marriage life" ([Lanka Wisdom](https://lankawisdom.com/astrology.html)).
- **Nature:** benefic; rajasic; the *daitya-guru* (teacher of the asuras).
- **Own:** Taurus & Libra. **Exalt:** 27° Pisces. **Debil:** 27° Virgo. **Moolatrikona:** Libra 0°–15°.

### 3.7 Senasuru — Saturn (Śani / Senasuru)
- **Kāraka:** discipline, time (kāla), longevity, sorrow, delay, labour, servants, the poor/masses, ageing, chronic disease, bones, teeth, detachment ([Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13)). Sri Lankan gloss: "pains, sadness, separations, sicknesses" ([Lanka Wisdom](https://lankawisdom.com/astrology.html)).
- **Nature:** the **Great Malefic** (*krūra*); slowest graha. **Special aspects: 3rd, 7th, 10th houses.**
- **Own:** Capricorn & Aquarius. **Exalt:** 20° Libra. **Debil:** 20° Aries. **Moolatrikona:** Aquarius 0°–20°.
- **Sri-Lanka note:** Saturn's 7½-year transit (*sāḍe-sāti*, Sinhala *Senasuru aṭa*) is a dominant popular-astrology concern in Sri Lanka.

### 3.8 Rāhu — North lunar node (Caput Draconis)
- **Definition:** the **ascending node** — where the Moon's orbit crosses the ecliptic going north; a computed point, not a body ([Lunar node, Wikipedia](https://en.wikipedia.org/wiki/Lunar_node)).
- **Kāraka:** worldly desire, obsession, foreign things, illusion, sudden events, unconventional gains, eclipses, poisons, addictions ([Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13)).
- **Nature:** malefic; behaves "like Saturn." Always retrograde (mean node). **No weekday, no undisputed rulership.** Exalt/debil disputed (see §4).

### 3.9 Ketu — South lunar node (Cauda Draconis)
- **Definition:** the **descending node**, exactly 180° opposite Rāhu.
- **Kāraka:** *mokṣa* (liberation), detachment, past-life residue, spirituality, perception, sudden loss, isolation ([Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13)).
- **Nature:** malefic but **spiritually benefic** (*mokṣa-kāraka*); behaves "like Mars." Always retrograde; opposite Rāhu at all times.

---

## 4. Exaltation & debilitation — exact degrees (APP-CRITICAL)

**The debilitation degree equals the exaltation degree, in the sign 180° opposite.** A graha is treated as exalted/debilitated *anywhere in the sign*, but reaches its **paramoccha** (deep peak) / **paramanīcha** (deepest fall) at the exact degree below — the point the rarity/strength math should use.

| Graha | Exaltation sign | **Exalt degree** | Debilitation sign | **Debil degree** |
|-------|-----------------|------------------|-------------------|------------------|
| Ravi (Sun) | Aries | **10° 00′** | Libra | **10° 00′** |
| Chandra (Moon) | Taurus | **3° 00′** | Scorpio | **3° 00′** |
| Kuja (Mars) | Capricorn | **28° 00′** | Cancer | **28° 00′** |
| Budha (Mercury) | Virgo | **15° 00′** | Pisces | **15° 00′** |
| Guru (Jupiter) | Cancer | **5° 00′** | Capricorn | **5° 00′** |
| Sikuru (Venus) | Pisces | **27° 00′** | Virgo | **27° 00′** |
| Senasuru (Saturn) | Libra | **20° 00′** | Aries | **20° 00′** |

Sources: [planetarypositions.com](https://planetarypositions.com/astrological-miscellany/2010/01/01/exaltation-debilitation-and-moola-trikona-chart/); confirmed by [Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13). These are the Bṛhat Parāśara Horā Śāstra (BPHS) values used throughout Indian and Sri Lankan Jyotisha.

> ### ⚠️ CRITICAL: Vedic degrees ≠ Western degrees
> Because the app is **sidereal Vedic (Lahiri)**, use the **Vedic/Parāśari** degrees above. The Western/Hellenistic tradition assigns **different exact degrees for three planets**, and mixing them will corrupt the strength math:
>
> | Graha | Vedic (USE THIS) | Western (DO NOT USE) |
> |-------|------------------|----------------------|
> | Sun | 10° Aries | 19° Aries |
> | Jupiter | 5° Cancer | 15° Cancer |
> | Saturn | 20° Libra | 21° Libra |
>
> (Moon 3° Taurus, Mercury 15° Virgo, Venus 27° Pisces, Mars 28° Capricorn agree in both systems.) The Western values appear in the general table on [Exaltation (astrology), Wikipedia](https://en.wikipedia.org/wiki/Exaltation_(astrology)), which itself notes Jupiter's *true* Vedic exaltation is 5° Cancer (in Puṣya nakṣatra).

### Node exaltation/debilitation — DISPUTED (flag)
Classical texts disagree and BPHS does not fix a degree for the nodes. Common assignments:
- **Rāhu:** exalted **Taurus** (or Gemini); debilitated **Scorpio** (or Sagittarius). One common "deep" figure is **20° Taurus** ([planetarypositions.com](https://planetarypositions.com/astrological-miscellany/2010/01/01/exaltation-debilitation-and-moola-trikona-chart/)); [Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13) gives Rāhu exalt Taurus / debil Scorpio.
- **Ketu:** exalted **Scorpio** (or Sagittarius); debilitated **Taurus** (or Gemini); some give **20° Scorpio**.
- **Do not hard-code a node exaltation degree** without a policy decision; treat as sign-level and uncertain.

---

## 5. Moolatrikona (mūlatrikoṇa) — ranges

A graha in its moolatrikona arc gives ~"75%" strength (below exaltation ~"100%", above plain own-sign) ([vedicmarga](https://vedicmarga.com/mool-trikona-signs/)).

| Graha | Moolatrikona sign | Degree arc | Remainder of sign |
|-------|-------------------|-----------|-------------------|
| Ravi | Leo | 0°–20° | 20°–30° = own sign |
| Chandra | Taurus | 4°–30° (some say 3°–30°) | (0°–3° = exalted arc) |
| Kuja | Aries | 0°–12° | 12°–30° = own sign |
| Budha | Virgo | 16°–20° | (0°–15° incl. exalt pt; 20°–30° own) |
| Guru | Sagittarius | 0°–10° | 10°–30° = own sign |
| Sikuru | Libra | 0°–15° | 15°–30° = own sign |
| Senasuru | Aquarius | 0°–20° | 20°–30° = own sign |

**Conflict flagged:** [planetarypositions.com](https://planetarypositions.com/astrological-miscellany/2010/01/01/exaltation-debilitation-and-moola-trikona-chart/) lists the Sun's moolatrikona as **1°–10° Leo** (minority view); the mainstream BPHS value is **0°–20° Leo** ([vedicmarga](https://vedicmarga.com/mool-trikona-signs/)). Prefer 0°–20°. Node moolatrikona is not classically fixed — omit.

---

## 6. Rulership summary (swakṣetra)

| Sign | Ruling graha | | Sign | Ruling graha |
|------|--------------|-|------|--------------|
| Meṣa / Aries | Kuja (Mars) | | Tulā / Libra | Sikuru (Venus) |
| Vṛṣabha / Taurus | Sikuru (Venus) | | Vṛścika / Scorpio | Kuja (Mars) |
| Mithuna / Gemini | Budha (Mercury) | | Dhanu / Sagittarius | Guru (Jupiter) |
| Kaṭaka / Cancer | Chandra (Moon) | | Makara / Capricorn | Senasuru (Saturn) |
| Siṃha / Leo | Ravi (Sun) | | Kumbha / Aquarius | Senasuru (Saturn) |
| Kanyā / Virgo | Budha (Mercury) | | Mīna / Pisces | Guru (Jupiter) |

Sun and Moon rule one sign each; the five *tārā-graha* each rule two. Rāhu/Ketu have **no classical sign rulership** (some later texts co-assign Rāhu→Aquarius, Ketu→Scorpio — non-canonical, flag).

---

## 7. Natural friendships & enmities (naisargika maitri)

Permanent relationships from BPHS (derived from lords of the 2/4/5/8/9/12 from a graha's moolatrikona = friends; 3/6/7/10/11 = enemies) ([vedicka](https://vedicka.com/planetary-friendship-enmity/); [prokerala](https://www.prokerala.com/astrology/planet-relationship.php)).

| Graha | Friends (*mitra*) | Neutral (*sama*) | Enemies (*śatru*) |
|-------|-------------------|------------------|-------------------|
| Ravi (Sun) | Moon, Mars, Jupiter | Mercury | Venus, Saturn |
| Chandra (Moon) | Sun, Mercury | Mars, Jupiter, Venus, Saturn | *(none)* |
| Kuja (Mars) | Sun, Moon, Jupiter | Venus, Saturn | Mercury |
| Budha (Mercury) | Sun, Venus | Mars, Jupiter, Saturn | Moon |
| Guru (Jupiter) | Sun, Moon, Mars | Saturn | Mercury, Venus |
| Sikuru (Venus) | Mercury, Saturn | Mars, Jupiter | Sun, Moon |
| Senasuru (Saturn) | Mercury, Venus | Jupiter | Sun, Moon, Mars |

Notes: the Moon has **no natural enemy**. Relationships are **not symmetric** (e.g. Sun counts Mercury neutral, but Mercury counts Sun a friend; Jupiter counts Venus an enemy, Venus counts Jupiter neutral). Rāhu/Ketu are omitted from the classical seven-graha maitri; where practitioners include them, Rāhu is usually friendly to Venus/Saturn/Mercury and Ketu to Mars/Venus/Saturn — **treat as non-canonical**.

---

## 8. Natural benefic / malefic (naisargika śubha/pāpa)

| Category | Grahas |
|----------|--------|
| **Natural benefics** (*śubha*) | Jupiter, Venus, **waxing** Moon, unafflicted Mercury |
| **Natural malefics** (*pāpa / krūra*) | Sun, Mars, Saturn, Rāhu, Ketu, **waning** Moon, Mercury-with-malefics |
| **Conditional** | **Moon** (benefic waxing, malefic waning); **Mercury** (takes the nature of its associations) |

Confirmed across [Dr Theja](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13) and standard BPHS. For the app: encode Moon by phase (angular distance from Sun) and Mercury by conjunction/aspect context rather than a static flag.

---

## 9. Orbital & synodic periods + mean daily motion (APP-CRITICAL)

The **synodic period** — time to return to the same configuration relative to Earth/Sun — is the primary input for how often two bodies conjoin, and therefore for conjunction-rarity ranking.

| Graha | Sidereal orbital period | **Synodic period (APP-CRITICAL)** | Mean daily motion (zodiacal) |
|-------|-------------------------|-----------------------------------|------------------------------|
| Ravi (Sun) | 365.256 d (1 sidereal yr) — Earth's orbit, geocentric | n/a (reference body) | 0°59′08″ ≈ **0.9856°/day** |
| Chandra (Moon) | **27.32 d** (sidereal month) | **29.53 d** (synodic month, new→new) | 13°10′35″ ≈ **13.176°/day** |
| Kuja (Mars) | 686.980 d (1.88 yr) | **779.94 d** (~2.14 yr) | 0°31′27″ ≈ 0.524°/day |
| Budha (Mercury) | 87.969 d (heliocentric) | **115.88 d** | mean ≈ Sun's 0.986°/day (tracks Sun) |
| Guru (Jupiter) | 4332.59 d (11.86 yr) | **398.88 d** (~1.09 yr) | 0°04′59″ ≈ 0.083°/day |
| Sikuru (Venus) | 224.701 d (heliocentric) | **583.92 d** (~1.60 yr) | mean ≈ Sun's 0.986°/day (tracks Sun) |
| Senasuru (Saturn) | 10759.22 d (29.46 yr) | **378.09 d** (~1.035 yr) | 0°02′01″ ≈ 0.0337°/day |
| Rāhu / Ketu (nodes) | **6793–6798 d ≈ 18.6 yr** (nodal regression, retrograde) | see note | **−0°03′11″ ≈ −0.0529°/day** (retrograde) |

Synodic periods: [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/), independently confirmed value-for-value by [eternalgadgetry — Ancient astronomy](http://www.eternalgadgetry.com/ancient_astronomy.html) (Mercury 115.88, Venus 583.92, Mars 779.94, Jupiter 398.88, Saturn 378.09 d). Sidereal orbital periods: NASA Fact Sheet. Moon 29.53 d synodic / 27.32 d sidereal: NASA Fact Sheet. Mean daily motions: classical horary values ([Anthony Louis](https://tonylouis.wordpress.com/2018/08/26/average-daily-motion-of-planets-in-horary/)). Node cycle 18.6 yr / ≈3′11″/day retrograde: [Lunar node, Wikipedia](https://en.wikipedia.org/wiki/Lunar_node).

**App implementation notes:**
- Mercury and Venus never stray far from the Sun (max elongation ~28° and ~47°), so their *long-term* geocentric mean motion equals the Sun's — the useful "how often do they conjoin the Sun" number is their **synodic period** (116 d, 584 d), not a daily rate.
- For **graha–graha** conjunction frequency, combine two synodic periods; e.g. the Jupiter–Saturn "great conjunction" recurs every **19.859 yr** ([Great conjunction, Wikipedia](https://en.wikipedia.org/wiki/Great_conjunction)) — a useful validation constant for the rarity engine.
- The nodes are **always in exact opposition** (Rāhu ⇄ Ketu 180°), so a body conjunct Rāhu is simultaneously opposite Ketu.

---

## 10. Retrograde (vakrī) behaviour

| Graha | Retrogrades? | Frequency | Typical duration | Notes |
|-------|--------------|-----------|------------------|-------|
| Ravi (Sun) | **Never** | — | — | Luminary |
| Chandra (Moon) | **Never** | — | — | Luminary |
| Kuja (Mars) | Yes | once per synodic ≈ 780 d (~26 mo) | ~58–81 days | Longest, rarest retro of the five |
| Budha (Mercury) | Yes | 3–4× per year | ~21–24 days | Most frequent |
| Guru (Jupiter) | Yes | once per synodic ≈ 399 d (~13 mo) | ~120 days (~4 mo) | Roughly annual |
| Sikuru (Venus) | Yes | once per synodic ≈ 584 d (~19.5 mo) | ~40–43 days | Retro at inferior conjunction |
| Senasuru (Saturn) | Yes | once per synodic ≈ 378 d (~12.4 mo) | ~138–140 days (~4.5 mo) | Slowest, longest retro span |
| Rāhu / Ketu | **Perpetually retrograde** (mean node) | continuous | — | *True* node oscillates and can go briefly direct |

In Jyotisha a retrograde *tārā-graha* is considered **strengthened** (*cheṣṭā-bala*), the opposite of Western weakening — relevant if the app scores dignity. Superior planets are retrograde precisely around opposition to the Sun; inferior planets around inferior conjunction.

---

## 11. Combustion — astaṅgata / asta / mauḍhya (APP-CRITICAL)

A graha within a set orb of the Sun is **combust** (Sinhala/Sanskrit *asta* = "set", *astaṅgata* = "gone to setting") and loses effective strength. Orbs are **per-planet**, and **smaller when the planet is retrograde** (it faces the Sun and sets sooner). These are the standard BPHS / *Sūrya Siddhānta* values, also in *Saravali* and *Phaladeepika* ([blog.pocketpandit — Combust planets](https://blog.pocketpandit.com/combust-planets/)).

| Graha | **Combustion orb (direct)** | **Combustion orb (retrograde)** |
|-------|-----------------------------|--------------------------------|
| Chandra (Moon) | **12°** | (n/a — Moon never retro) |
| Kuja (Mars) | **17°** | 17° (some give 8°) |
| Budha (Mercury) | **14°** | **12°** |
| Guru (Jupiter) | **11°** | 11° |
| Sikuru (Venus) | **10°** | **8°** |
| Senasuru (Saturn) | **15°** | 15° |
| Ravi (Sun) | n/a (is the combusting body) | — |
| Rāhu / Ketu | n/a (shadow points, not combust) | — |

An optional tighter "**deep/critical combustion**" (Kerala tradition, from *Saravali* / *Jataka Parijata*): Mercury 8.5°, Venus 4.5°, Mars 7°, Jupiter 9°, Saturn 15° ([blog.pocketpandit](https://blog.pocketpandit.com/combust-planets/)). Use only if the app wants a graded combustion severity.

**App note:** combustion *is* a Sun-conjunction event, so the same engine that ranks graha–graha conjunction rarity should flag *astaṅgata* whenever any of Moon/Mars/Mercury/Jupiter/Venus/Saturn falls inside its orb of Ravi, switching to the retrograde orb where applicable.

---

## 12. Sri-Lanka-specific vs pan-Indian Jyotisha — summary

**Shared with all Parāśari Jyotisha (identical numbers, safe to reuse):** the nine grahas, their karakas, benefic/malefic classes, own-sign/exaltation/debilitation signs **and degrees**, moolatrikona arcs, naisargika friendships, orbital/synodic periods, combustion orbs. Sri Lankan astrology is sidereal Vedic and inherits BPHS values wholesale — none of the §4/§9/§11 numbers change for Sri Lanka.

**Distinctly Sri Lankan:**
- **Nomenclature:** Sinhala names (Ravi, Sandu, Kuja, Budha, Guru, Sikuru, Senasuru, Rāhu, Ketu) and the graha-keyed Sinhala weekdays (§1).
- **Chart vocabulary:** the birth chart is the **Kendaraya**; the two primary charts are **Lagna (Rāśi)** and **Navāṃśa (Nawānsaka)**; the six divisional set is **Ṣaḍvarga** ([Lanka Wisdom](https://lankawisdom.com/astrology.html)).
- **Almanac & timing:** the annual **Litha** (national almanac) and **nekath** (auspicious electional moments) govern daily life; the **Sinhala–Tamil New Year** (Aluth Avurudda) is timed by the Sun's sidereal ingress from Meena into Meṣa — a Sri Lankan civil-astrological institution.
- **Emphasis:** Senasuru periods (*Senasuru aṭa* / sāḍe-sāti) and Kuja dosha are especially prominent in popular Sinhala practice.
- **Ayanamsa caveat (flag):** most Sri Lankan astrologers and this app use **Lahiri (Chitrapaksha)**, but the traditional government **Litha** has historically used a slightly different ayanamsa; small ingress-timing differences can result. Confirm the app standardises on Lahiri.

---

## 13. Uncertainties & conflicts (flagged)

1. **Node exaltation/debilitation & rulership are not canonically fixed.** Rāhu exalt Taurus *or* Gemini; Ketu Scorpio *or* Sagittarius; degrees (~20°) are late/minority. Do not hard-code node uccha/nīcha without a documented policy. (§4)
2. **Sun's moolatrikona arc:** mainstream 0°–20° Leo vs [planetarypositions.com](https://planetarypositions.com/astrological-miscellany/2010/01/01/exaltation-debilitation-and-moola-trikona-chart/) minority 1°–10° Leo. Prefer 0°–20°. (§5)
3. **Moon's moolatrikona lower bound:** 3° vs 4° Taurus across sources. (§5)
4. **Western vs Vedic exaltation degrees** for Sun/Jupiter/Saturn — a live foot-gun; the app must use the Vedic set. (§4)
5. **Retrograde combustion orbs** for Mars/Jupiter/Saturn vary slightly by text (e.g. some give Mars retro 8°). Values in §11 are the common set. (§11)
6. **Node cycle length:** cited variously as 6793–6798 days / 18.6 yr; pick one constant (18.5996 tropical yr is the precise mean-node regression). (§9)
7. **Ayanamsa:** Sri Lankan Litha vs Lahiri may differ by a few arc-minutes — affects ingress/conjunction timing, not the dignities. (§12)
8. Sri Lankan sources ([Lanka Wisdom](https://lankawisdom.com/astrology.html)) list Saturn as "Shani" rather than the vernacular "Senasuru"; both are current in Sri Lanka. The weekday *Senasurada* confirms Senasuru is authentic Sinhala.

---

## Sources

- [Navagraha — Wikipedia](https://en.wikipedia.org/wiki/Navagraha)
- [Exaltation (astrology) — Wikipedia](https://en.wikipedia.org/wiki/Exaltation_(astrology)) (Western-vs-Vedic degree contrast)
- [Lunar node — Wikipedia](https://en.wikipedia.org/wiki/Lunar_node)
- [Great conjunction — Wikipedia](https://en.wikipedia.org/wiki/Great_conjunction)
- [Dr Theja — The 9 Grahas (Planets)](https://theja.com.au/The-9-Grahas-(Planets)-PageGroup/13) (Sri Lankan Sinhala names + karakas)
- [Lanka Wisdom — Sri Lanka Astrology & Sinhala Horoscope](https://lankawisdom.com/astrology.html) (Sri-Lanka-specific practice)
- [planetarypositions.com — Exaltation, Debilitation & Moola-trikona chart](https://planetarypositions.com/astrological-miscellany/2010/01/01/exaltation-debilitation-and-moola-trikona-chart/)
- [vedicmarga — Mool Trikona signs](https://vedicmarga.com/mool-trikona-signs/)
- [vedicka — Planetary Friendship & Enmity](https://vedicka.com/planetary-friendship-enmity/)
- [prokerala — Planet Relationship (Naisargik/Tatkalik)](https://www.prokerala.com/astrology/planet-relationship.php)
- [blog.pocketpandit — Combust Planets](https://blog.pocketpandit.com/combust-planets/)
- [NASA Planetary Fact Sheet (NSSDCA)](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) (orbital & synodic periods)
- [eternalgadgetry — Ancient astronomy and the naked-eye planets](http://www.eternalgadgetry.com/ancient_astronomy.html) (synodic-period confirmation)
- [Anthony Louis — Average Daily Motion of Planets in Horary](https://tonylouis.wordpress.com/2018/08/26/average-daily-motion-of-planets-in-horary/)

---

## Verification (independent check)

An adversarial re-check of the APP-CRITICAL numerics was run against independent sources on 2026-07-04. Every app-critical value tested was **confirmed**; no corrections were required.

**Exaltation/debilitation degrees (§4).** Vedic set confirmed: Sun 10° Aries, Moon 3° Taurus, Mars 28° Capricorn, Mercury 15° Virgo, Jupiter 5° Cancer, Venus 27° Pisces, Saturn 20° Libra. The three Vedic≠Western foot-guns (Sun 10° vs 19°, Jupiter 5° vs 15°, Saturn 20° vs 21°) are real and correctly called out. Sources: [PocketPandit — Planetary Degrees](https://blog.pocketpandit.com/planetary-degrees/), [Exaltation (astrology), Wikipedia](https://en.wikipedia.org/wiki/Exaltation_(astrology)).

**Synodic periods (§9).** Confirmed value-for-value: Mercury 115.88 d, Venus 583.92 d, Mars 779.94 d, Jupiter 398.88 d, Saturn 378.09 d. Sidereal orbital periods (Mercury 87.969, Venus 224.701, Mars 686.980, Jupiter 4332.59, Saturn 10759.22 d) match NASA values, and the derived mean daily motions (360°/period) are internally consistent to the stated arc-second figures. Sources: [In-The-Sky.org — Synodic period](https://in-the-sky.org/article.php?term=synodic_period), [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/).

**Node cycle & motion (§9).** Confirmed: nodal regression period 6798.38 d = 18.613 yr; mean westward (retrograde) drift **0.05295°/day**, matching the note's −0°03′11″ ≈ −0.0529°/day. Source: [Lunar node, Wikipedia](https://en.wikipedia.org/wiki/Lunar_node).

**Great-conjunction validation constant (§9).** Confirmed: Jupiter–Saturn great conjunction recurs on average every **19.86 yr** (note gives 19.859). Source: [Great conjunction, Wikipedia](https://en.wikipedia.org/wiki/Great_conjunction).

**Rulerships (§6) and natural friendships (§7).** The swakṣetra grid is confirmed. The naisargika-maitri table matches the canonical BPHS-derived table used in standard references (Sun: F Mo/Ma/Ju, N Me, E Ve/Sa; Mercury: F Su/Ve, N Ma/Ju/Sa, E Mo; Mars: F Su/Mo/Ju, N Ve/Sa, E Me; etc.), including the correct asymmetries (Sun→Mercury neutral while Mercury→Sun friend; Jupiter→Venus enemy while Venus→Jupiter neutral) and the Moon having no natural enemy. Note: some aggregator sites (e.g. prokerala's rendered table) show minor variants for Mars/Mercury (Mars–Saturn as enemy; Mercury–Sun as enemy) — these are the pure house-count derivation before the standard neutral-adjustment, not the canonical published table; the note's version is the mainstream one. Sources: [vedicka](https://vedicka.com/planetary-friendship-enmity/), [astrojyoti — planetary friendship](https://www.astrojyoti.com/lesson6.htm).

**Items correctly flagged as disputed** (not errors): node exaltation/debilitation degrees and node rulership (§4, §13); Sun's moolatrikona 0°–20° vs 1°–10° Leo (§5); Moon's moolatrikona 3° vs 4° lower bound (§5); retrograde combustion orbs for Mars/Jupiter/Saturn (§11); Litha-vs-Lahiri ayanamsa drift (§12). These are genuine tradition-level ambiguities and are handled appropriately (sign-level / policy-decision language rather than hard-coded degrees).

**Overall:** the app-critical dignity degrees, orbital/synodic periods, node cycle, and validation constants are accurate and safe to feed the rarity/strength engine. Overall confidence: **high**.
