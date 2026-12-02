# Authoritative sources & Sinhala glossary

Reference note for **Star Math Mansplained**. Covers (1) the authoritative Sri Lankan
astrology sources the app's numbers should be checked against — almanac (*litha*)
publishers, the government auspicious-times committee, and the classical texts that
underpin the system; (2) a **Sinhala ↔ Sanskrit ↔ English glossary** of the load-bearing
terms; and (3) a plain, sourced statement of how Sri Lankan (Sinhala) Jyotisha **aligns
with and differs from** mainstream pan-Indian Vedic Jyotisha.

The single most important engineering fact up front: **Sri Lankan traditional astrology is
sidereal (nirayana) Vedic astrology computed on the Lahiri / Chitrapaksha ayanamsa** — the
same ayanamsa Indian ephemerides use ([Clickastro — Sri Lanka Astrology](https://www.clickastro.com/blog/sri-lanka-astrology/)).
What is distinctly Sri Lankan is vernacular Sinhala vocabulary, the *litha* almanac
tradition, Poya observance, a wider **20-porondam** marriage-matching system, and the
nationally observed **sidereal solar New Year**. The underlying jyotisha math is shared;
see the "aligns and differs" section for the precise seams.

---

## Part 1 — Authoritative Sri Lankan sources

### 1.1 The government auspicious-times body (the "Nakath Committee")

Sri Lanka is unusual in that the state itself publishes an official set of auspicious times
each year for the Sinhala & Tamil New Year (*Aluth Avurudu*). This is the closest thing to
a "Government Nakath Committee".

| Item | Detail | Source |
|------|--------|--------|
| Body | **State Astrologers' Committee** (රාජ්‍ය නැකත් කමිටුව), a panel of traditional astrologers | [Ada Derana](https://www.adaderana.lk/news/98199/buddha-sasana-ministry-issues-statement-over-new-year-auspicious-times) |
| Parent ministry | **Ministry of Buddha Sasana, Religious and Cultural Affairs** | [Ada Derana](https://www.adaderana.lk/news/98199/buddha-sasana-ministry-issues-statement-over-new-year-auspicious-times) |
| Established | State Auspicious (Nakath) Committee set up **1993** to publish official ritual times annually | [PublicWorks — editorial-decision essay](https://www.publicworks.store/post/how-an-editorial-decision-altered-a-600-year-old-festival) |
| Output | **Nakath Seettuwa** (නැකත් සීට්ටුව) — the auspicious-times sheet; formally presented to the President and the Maha Sangha, then to the public | [Presidential Secretariat](https://www.presidentsoffice.gov.lk/index.php/2023/04/03/nekath-seettuwa-the-auspicious-times-for-the-new-year-presented-to-the-president/) |
| 2024–26 upheaval | The long-standing committee was **dissolved in 2024** amid disputes; for 2026 the Ministry re-convened a **unified panel** across almanac traditions (Epa + Thirasara) to issue one national schedule | [Sunday Times](https://www.sundaytimes.lk/240324/news/only-time-will-tell-if-official-and-dissenting-seers-sort-out-auspicious-day-553029.html); [Gossip Lanka (2026)](https://english.gossiplankanews.com/2026/03/the-government-approved-auspicious.html) |

The Nakath Seettuwa fixes: the **nonagathe** (neutral period) boundaries, the sighting of
the new moon, old-year and new-year bathing, lighting the hearth, first meal, commencing
work, and anointing — each with an exact clock time and often a compass direction and a
colour ([Welcome Sri Lanka — Neketh Seetuwa 2026](https://www.welcomesrilanka.com/blog/neketh-seetuwa-sri-lanka-2026)).
For the app, this is the authoritative, government-blessed public dataset of a real
sidereal-solar event each April (see §3.4).

> ⚠️ **Source-conflict flag.** In practice several private astrologers dissent from the
> official sheet each year and publish their own times; the "official" set is a
> consensus/political artifact, not a unique mathematical truth. Treat the Nakath Seettuwa
> as *an* authoritative reference, not *the* ground truth for the underlying transit
> instant, which you should compute yourself ([Sunday Times](https://www.sundaytimes.lk/240324/news/only-time-will-tell-if-official-and-dissenting-seers-sort-out-auspicious-day-553029.html)).

### 1.2 Almanac (*litha* / *panchanga litha*) publishers

The printed almanac is the **පංචාංග ලිත** (*Panchanga Litha*). Reading it to pick
auspicious moments is **නැකත්** (*nekath*). The dominant houses:

| Almanac | Publisher / lineage | Notes | Source |
|---------|--------------------|-------|--------|
| **Epa Panchanga Litha** (ඈපා පංචාංග ලිත) | Epa family (Epa Appuhamy & Co.), 5 generations | **The** benchmark ephemeris in Sri Lanka; "the most accurate and widely used" | [Daily News archive](https://archives.dailynews.lk/2004/03/09/fea07.html); [Epa Printers](https://www.epalk.com/book_shop_&_publishers.php) |
| **Thirasara Panchanga Litha** | Independent tradition | The other tradition the 2026 unified panel drew from | [Gossip Lanka 2026](https://english.gossiplankanews.com/2026/03/the-government-approved-auspicious.html) |
| **Lanka Panchanga Gruhasputha Litha** | R. K. Rohan Sisirakumara | "Gruhasputha" = computed planetary-longitude almanac | [Makeen Books](https://makeenbooks.com/app/book/Lanka-Panchanga-Gruhasputha-Litha-2018---2019-9783005486000/8692239) |
| **M. D. Gunasena Panchanga Litha** | M. D. Gunasena & Co. (major SL publisher) | Widely distributed retail almanac | [M.D. Gunasena](https://mdgunasena.com/product-tag/panchanga-litha/) |
| **Palapala Litha** (පලාපල ලිත) | Generic term / several publishers | "Predictions almanac" — the popular fortune-telling annual | [Lakpura](https://lakpura.com/pages/palapala-litha) |

**Epa lineage — the historically load-bearing facts** (the app's "why Lahiri-sidereal" story
is really the Epa story):

- Founder **Don Philip Epa Appuhamy** (b. 1810, Weihena, Walallawita Korale, Bentota),
  son of the astrologer Don Simon Epa Appuhamy ("Bala Mahathmaya") ([Daily News](https://archives.dailynews.lk/2004/03/09/fea07.html)).
- With the astrologer *Ahungalle Gurunnanse* he printed **the first almanac in Sri Lanka in
  1853**, then his own **Epa Panchanga Litha from 1854/1855** ([Daily News](https://archives.dailynews.lk/2004/03/09/fea07.html);
  [PublicWorks](https://www.publicworks.store/post/how-an-editorial-decision-altered-a-600-year-old-festival)).
  (An earlier sibling note cites Don Pilip De Silva Apa, 1857 — treat the **1853–1857**
  window and exact name spelling as unsettled; see Uncertainties.)
- **The calculation methods Epa used are still the ones used today** and were adopted by
  other Sri Lankan astrologers — i.e. Epa effectively standardised the national computation
  ([Daily News](https://archives.dailynews.lk/2004/03/09/fea07.html)).
- The single-sheet print format led Epa to *curate* which rituals survived; omitted regional
  rites were forgotten — a genuine Sri-Lanka-specific divergence driven by print, not
  astronomy ([PublicWorks](https://www.publicworks.store/post/how-an-editorial-decision-altered-a-600-year-old-festival)).

### 1.3 Digital / software sources (modern, computed)

These compute charts programmatically and are the practical cross-check for the app's
numbers (most run Lahiri-sidereal):

| Source | Type | Source |
|--------|------|--------|
| **litha.lk** | Online Sinhala almanac / daily nekath | [litha.lk](https://litha.lk/) |
| **Lak Handahana (lakhandahana.com)** | Pioneer Sri Lankan astrology software for professionals | [lakhandahana.com](https://lakhandahana.com) |
| **sinhalahoroscope.com** | Free Sinhala *kendaraya* generator | [sinhalahoroscope.com](https://sinhalahoroscope.com/) |
| **Kapruka Horoscope Services** | Commercial horoscope / matching | [kapruka.com](https://www.kapruka.com/horescope/horoscopeMainForm.jsp) |
| **porondam.lk / purahada.lk / kendra.lk** | 20-porondam matching engines | [porondam.lk](https://porondam.lk/); [kendra.lk](https://kendra.lk/horoscopes-matching/) |

For **arc-second numeric authority** on the ayanamsa itself, use a Swiss-Ephemeris-based
reference (e.g. Jagannatha Hora), not an almanac scan ([Jagannatha Hora — Lahiri value](https://jagannathhora.com/lahiri-ayanamsa-value/)).

### 1.4 Classical texts that underpin the system (shared with pan-Indian Jyotisha)

Sinhala Jyotisha does **not** run on separate classical formulae; it inherits the Sanskrit
canon. The app's algorithms trace to these:

| Text | Author / date | Contributes | Source |
|------|---------------|-------------|--------|
| **Brihat Parashara Hora Shastra** (BPHS) | attrib. Maharishi Parashara | Foundational natal astrology; **Vimshottari dasha** definition | [Wikipedia](https://en.wikipedia.org/wiki/Brihat_Parashara_Hora_Shastra) |
| **Brihat Jataka** | Varahamihira, 6th c. CE | Core predictive (*phala*) horoscopy; yogas, dashas | [Grokipedia](https://grokipedia.com/page/Brihat_Jataka) |
| **Saravali** | Kalyana Varma | 53-chapter compendium: signs, planets, yogas, dashas | [Internet Archive](https://archive.org/details/saravaliofkalyanavarmasanthanamr.astrology_202003_28_Z) |
| **Surya Siddhanta** | attrib. Lāṭadeva (4th–9th c. CE) | Geocentric planetary-motion / ephemeris computation | [Wikipedia](https://en.wikipedia.org/wiki/Surya_Siddhanta) |
| **Grahalaghava** | Ganesha Daivajna (1520 CE) | Simplified siddhantic almanac algorithms (used by traditional *litha* makers) | [Panchangam — Wikipedia](https://en.wikipedia.org/wiki/Panchangam) |
| **Ravana Samhita** | attrib. King Ravana (legendary Lankan) | The Sri-Lanka-claimed classical treatise on astrology/palmistry | [Ceylon History](https://ceylonhistory.com/en/stories/ancient-astronomy/) |

Local heritage framing: Sri Lankan tradition claims deep astrological roots via **King
Ravana** and the **Ravana Samhita**, transmits knowledge on **ola-leaf (palm-frond)
horoscopes**, and historically placed *"a doctor, an astrologer and a priest per 16
villages"* under King Dutugemunu (161–137 BCE) ([Ceylon History](https://ceylonhistory.com/en/stories/ancient-astronomy/)).
Sinhala astrology is described locally as *Indian Vedic astrology with modifications from
the Ravana lineage and Buddhist teachings* ([lankawisdom.com](https://lankawisdom.com/astrology.html)).

---

## Part 2 — Sinhala ↔ Sanskrit ↔ English glossary

Sinhala astrological vocabulary is largely **tatsama** (direct Sanskrit borrowings), so
Sinhala and Sanskrit terms usually coincide; the vernacular spoken forms (esp. planet and
weekday names) are where Sinhala diverges. Sinhala script + romanization given.

### 2.1 Core framework terms

| Sinhala (script) | Romanized | Sanskrit (IAST) | English / meaning | Source |
|------------------|-----------|-----------------|-------------------|--------|
| ග්‍රහ / ග්‍රහයෝ | graha / grahayō | graha | planet ("attracting object"); the 9 grahas | [lankawisdom](https://lankawisdom.com/astrology.html) |
| රාශිය | rāśiya | rāśi | zodiac sign (30° division) | [Talkpal](https://talkpal.ai/culture/what-are-the-traditional-terms-for-astrological-signs-in-sinhala/) |
| නක්ෂත්‍රය / නැකත | nakṣatraya / nækata | nakṣatra | lunar mansion (27 of them); also "auspicious star/moment" | [lankawisdom](https://lankawisdom.com/astrology.html) |
| නැකත් | nekath | nakṣatra (pl.) | the practice of auspicious timing; almanac reading | [suhadaastrology](https://suhadaastrology.lk/blog/auspicious-times-sacred-moments-nakath-sri-lankan-culture) |
| ලග්නය | lagnaya | lagna | ascendant / rising sign | [Lagna — Wikipedia](https://en.wikipedia.org/wiki/Lagna) |
| කේන්දරය | kēndaraya | kendra (root) | **the birth horoscope / natal chart** (the Sinhala word for the whole horoscope) | [lankawisdom](https://lankawisdom.com/astrology.html) |
| හඳහන | han̆dahana | — | horoscope (native Sinhala synonym for *kendaraya*) | [sinhalahoroscope](https://sinhalahoroscope.com/) |
| භාවය | bhāvaya | bhāva | house (12 houses of the chart) | [lankawisdom](https://lankawisdom.com/astrology.html) |
| දශාව | daśāva | daśā | planetary period (Vimshottari) | [dasha note] [Wikipedia](https://en.wikipedia.org/wiki/Dasha_(astrology)) |
| පොරොන්දම් | porondam | (kūṭa) | marriage-compatibility factors | [kendra.lk](https://kendra.lk/horoscopes-matching/) |
| පංචාංග ලිත | panchānga litha | pañcāṅga | the almanac / ephemeris | [Makeen](https://makeenbooks.com/app/book/Epa-Panchanga-Litha-2017-2018-9789554943629/8692240) |
| ජ්‍යෝතිෂ්‍ය | jyōtiṣya | jyotiṣa | astrology ("science of light") | [lankawisdom](https://lankawisdom.com/astrology.html) |

> **Naming caution (kendara vs kendra).** In Sinhala, **කේන්දරය *kendaraya*** means the
> *whole horoscope*. Do not confuse it with Sanskrit **kendra** = the *angular houses*
> (1/4/7/10). Same root, different scope — a real trap for the app's labels.

### 2.2 The nine grahas (with Sinhala vernacular + weekday)

Note the split between the **literary/Sanskrit** name and the **spoken Sinhala** name; the
spoken names survive in the weekday names, which is how you can verify them.

| # | English | Sanskrit | Sinhala literary | Sinhala spoken | Weekday (Sinhala) |
|---|---------|----------|------------------|----------------|-------------------|
| 1 | Sun | Sūrya / Ravi | රවි (Ravi) | ඉරු / ඉර (Iru / Ira) | ඉරිදා *Iridā* (Sun) |
| 2 | Moon | Candra / Soma | චන්ද්‍ර (Chandra) | සඳ / හඳ (San̆da / Han̆da) | සඳුදා *Sandudā* |
| 3 | Mars | Maṅgala / Kuja | කුජ (Kuja) | අඟහරු (Aňgaharu) | අඟහරුවාදා *Aňgaharuwādā* |
| 4 | Mercury | Budha | බුධ (Budha) | බුධ (Budha) | බදාදා *Badādā* |
| 5 | Jupiter | Guru / Bṛhaspati | ගුරු (Guru) | බ්‍රහස්පති (Brahaspathi) | බ්‍රහස්පතින්දා *Brahaspathindā* |
| 6 | Venus | Śukra | සිකුරු (Sikuru) | සිකුරු (Sikuru) | සිකුරාදා *Sikurādā* |
| 7 | Saturn | Śani | ශනි (Shani) | සෙනසුරු (Senasuru) | සෙනසුරාදා *Senasurādā* |
| 8 | N. lunar node | Rāhu | රාහු (Rāhu) | රාහු (Rāhu) | — (shadow graha) |
| 9 | S. lunar node | Ketu | කේතු (Kētu) | කේතු (Kētu) | — (shadow graha) |

Sources: [WhatIsCalled — planets in Sinhalese](https://www.whatiscalled.com/planet-names-in-sinhalese/);
[lankawisdom](https://lankawisdom.com/astrology.html); [Navagraha — Wikipedia](https://en.wikipedia.org/wiki/Navagraha);
weekday cross-check from sibling `dasha-vimshottari.md`. Rahu/Ketu are the **chāyā graha**
(shadow planets — the Moon's ascending/descending nodes), added to the navagraha by ~8th–9th
c. CE ([Navagraha — Wikipedia](https://en.wikipedia.org/wiki/Navagraha)).

### 2.3 The twelve rasi (summary — full table in `rasi.md`)

Mesha (මේෂ, Aries) · Vrushabha (වෘෂභ, Taurus) · Mithuna (මිථුන, Gemini) · Kataka (කටක,
Cancer) · Sinha (සිංහ, Leo) · Kanya (කන්‍යා, Virgo) · Thula (තුලා, Libra) · Vrushchika
(වෘශ්චික, Scorpio) · Dhanu (ධනු, Sagittarius) · Makara (මකර, Capricorn) · Kumbha (කුම්භ,
Aquarius) · Meena (මීන, Pisces). Sign names are Sanskrit *tatsama*; each spans exactly
**30°** ([Talkpal](https://talkpal.ai/culture/what-are-the-traditional-terms-for-astrological-signs-in-sinhala/);
sibling `rasi.md`).

> ⚠️ Popular Sinhala dictionaries mistranslate Cancer as *piḷikāva* ("crab/cancer disease");
> the correct **astrological** term is **කටක (Kataka)** — never *piḷikāva* (per `rasi.md`).

### 2.4 Chart, technique & timing terms

| Sinhala | Romanized | Sanskrit / English | Meaning | Source |
|---------|-----------|--------------------|---------|--------|
| නවාංශකය | nawānsakaya | navāṃśa (D9) | the 1/9 divisional chart; 2nd-most-used chart in SL | [lankawisdom](https://lankawisdom.com/astrology.html) |
| ෂඩ්වර්ග | shaḍvarga | ṣaḍvarga | the "six divisional charts" set used in SL readings | [lankawisdom](https://lankawisdom.com/astrology.html) |
| අන්තර් දශාව / භුක්තිය | antar daśāva / bhuktiya | antardaśā / bhukti | dasha sub-period | sibling `dasha-vimshottari.md` |
| ග්‍රහ දෘෂ්ටිය | graha dṛṣṭiya | graha dṛṣṭi | planetary aspect ("planetary showing") | [lankawisdom](https://lankawisdom.com/astrology.html) |
| ගෝචරය | gōcharaya | gocara | current transits | [lankawisdom](https://lankawisdom.com/astrology.html) |
| සුබ නැකත | subha nækata | śubha muhūrta | auspicious moment | [suhadaastrology](https://suhadaastrology.lk/blog/auspicious-times-sacred-moments-nakath-sri-lankan-culture) |
| පුණ්‍ය කාලය | puṇya kālaya | puṇya kāla | meritorious/neutral transit period (esp. New Year) | [Sinhalese New Year — Wikipedia](https://en.wikipedia.org/wiki/Sinhalese_New_Year) |
| නොනගතේ | nonagathē | (a-nakṣatra) | the "no-star" neutral period between old & new year | [Sinhalese New Year — Wikipedia](https://en.wikipedia.org/wiki/Sinhalese_New_Year) |
| පුර පක්ෂය / අව පක්ෂය | pura / ava pakṣaya | śukla / kṛṣṇa pakṣa | waxing / waning fortnight | sibling `panchanga.md` |
| පොහොය | pohoya (poya) | pūrṇimā (full) | Poya day — full-moon Buddhist holiday | [Poya — Wikipedia](https://en.wikipedia.org/wiki/Poya) |
| ලිත | litha | — | almanac / ephemeris (native Sinhala) | [lankawisdom](https://lankawisdom.com/astrology.html) |

### 2.5 The 20 porondam (marriage compatibility)

Sri Lankan matching (*porondam gælapīma*, පොරොන්දම් ගැලපීම) checks up to **20** porondam:
the common **10**, plus an "additional 10" for deeper physical/emotional/spiritual analysis
([kendra.lk](https://kendra.lk/horoscopes-matching/); [purahada.lk](https://purahada.lk/porondam.php)).

| # | Porondama | Checks | | # | Porondama | Checks |
|---|-----------|--------|---|---|-----------|--------|
| 1 | Nekath (Dina) | star/day harmony | | 11 | Varna | caste/spiritual grade |
| 2 | Gana | temperament (deva/manushya/rakshasa) | | 12 | **Naadi** | genes, progeny, health |
| 3 | Mahendra | prosperity, progeny | | 13 | Vruksha | tree/longevity |
| 4 | Stree Deerga | wife's longevity/welfare | | 14 | Ayusha | lifespan |
| 5 | **Yoni** | sexual compatibility | | 15 | Pakshi | bird symbol |
| 6 | **Rashi** | emotional bond (Moon sign) | | 16 | Bhootha | elemental |
| 7 | Rashi Adhipathi | sign-lord friendship | | 17 | Gothra | lineage |
| 8 | Vashya | mutual attraction/control | | 18 | Linga | gender polarity |
| 9 | **Rajju** | longevity of marriage (most weighted) | | 19 | Dina | day/star distance |
| 10 | Veda | affliction/obstruction | | 20 | Graha | planetary friendship |

Source: [kendra.lk 20 porondam](https://kendra.lk/horoscopes-matching/). The first 10 are
the routinely-used set; **Naadi, Rajju and Yoni** are treated as the highest-stakes (a
Naadi or Rajju clash is often a deal-breaker) ([WebSearch summary of SL matching sites](https://purahada.lk/porondam.php)).

---

## Part 3 — Sri Lankan (Sinhala) vs mainstream Indian Vedic Jyotisha

### 3.1 What is identical (the math the app runs)

- **Zodiac:** sidereal (nirayana), not tropical.
- **Ayanamsa:** **Lahiri / Chitrapaksha** — Spica (Chitra) fixed at 0° Libra sidereal
  ([Sinhalese New Year — Wikipedia](https://en.wikipedia.org/wiki/Sinhalese_New_Year);
  [Jagannatha Hora](https://jagannathhora.com/lahiri-ayanamsa-value/)).
- **Core structures:** 9 grahas, 12 rasi (30° each), 27 nakshatra (13°20′ each), 12 bhava,
  Vimshottari dasha (120-year cycle) — all from the shared Sanskrit canon (§1.4).
- **Panchanga limbs:** tithi, vara, nakshatra, yoga, karana — identical definitions
  (sibling `panchanga.md`).

### 3.2 What is distinctly Sri Lankan

| Feature | Sri Lanka (Sinhala) | Mainstream India | Source |
|---------|---------------------|------------------|--------|
| Vocabulary | Sinhala vernacular (*kendaraya, nekath, litha, handahana*) | Sanskrit / regional | [lankawisdom](https://lankawisdom.com/astrology.html) |
| Marriage matching | **20 porondam** (10 core + 10 extra) | **Ashtakoota — 8 kutas / 36 gunas** | [kendra.lk](https://kendra.lk/horoscopes-matching/) |
| Almanac lineage | **Epa Panchanga Litha** (est. 1853–54) standardised national computation | Many regional panchangas (Vishwavijaya, etc.) | [Daily News](https://archives.dailynews.lk/2004/03/09/fea07.html) |
| State role | Government **State Astrologers' Committee** issues an *official* Nakath Seettuwa | No single national auspicious-times authority | [Ada Derana](https://www.adaderana.lk/news/98199/buddha-sasana-ministry-issues-statement-over-new-year-auspicious-times) |
| Religious frame | **Theravāda Buddhist** overlay; **Poya** full-moon days are civil holidays | Predominantly Hindu | [Poya — Wikipedia](https://en.wikipedia.org/wiki/Poya) |
| Heritage myth | **King Ravana / Ravana Samhita** claimed as origin | Vedic ṛṣi lineage (Parashara etc.) | [Ceylon History](https://ceylonhistory.com/en/stories/ancient-astronomy/) |
| New Year | Nation-wide **nonagathe** work-stoppage + puṇya kāla | Regional (Tamil Puthandu, Vishu, Baisakhi) | [Sinhalese New Year — Wikipedia](https://en.wikipedia.org/wiki/Sinhalese_New_Year) |

### 3.3 The 20-porondam vs Ashtakoota difference (the sharpest divergence)

India's classic matching is **Ashtakoota** — 8 kutas scored out of **36 gunas** (Varna,
Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot, Nadi). Sri Lanka uses a **broader 20-factor
porondam** system: it *includes* the Ashtakoota-equivalents (Yoni, Gana, Rashi, Nadi, etc.)
but adds ~12 more (Mahendra, Stree Deerga, Rajju, Vedha, Vruksha, Pakshi, Bhootha, Linga…),
giving a more granular physical/emotional/spiritual reading
([kendra.lk](https://kendra.lk/horoscopes-matching/); [purahada.lk](https://purahada.lk/porondam.php)).
For the app: **do not assume 36-guna scoring** for a Sri Lankan user — expect the 20-porondam
pass/fail-per-factor model.

### 3.4 Sinhala New Year — a national sidereal event (app-relevant)

The Sinhala & Tamil New Year is the **Sun's sidereal ingress from Meena (Pisces) into Mesha
(Aries)** — i.e. **Mesha Sankranti** on the Lahiri sidereal zodiac, mid-April
([Sinhalese New Year — Wikipedia](https://en.wikipedia.org/wiki/Sinhalese_New_Year);
[Mesha Sankranti — Wikipedia](https://en.wikipedia.org/wiki/Mesha_Sankranti)). Key numbers:

- The transit ("*nonagathe*" / *puṇya kālaya*) is conventionally **12 hours 48 minutes**
  long, split into two halves of **6 h 24 m**; the **halfway point is the dawn of the New
  Year** ([party.alibaba New Year math](https://party.alibaba.com/newyear/how-is-tamil-new-year-calculated); [Sinhalese New Year — Wikipedia](https://en.wikipedia.org/wiki/Sinhalese_New_Year)).
- During *nonagathe* the whole country stops secular work — "neither auspicious nor
  inauspicious", reserved for temple/merit ([Welcome Sri Lanka](https://www.welcomesrilanka.com/blog/neketh-seetuwa-sri-lanka-2026)).

This is the cleanest real-world validation target for the app's Lahiri sidereal solar
longitude: your computed Sun-enters-Mesha instant should match the published Nakath Seettuwa
to within minutes.

---

## Uncertainties & source conflicts (flagged, not guessed)

1. **Exact Epa founding year & founder spelling.** Sources give **1853** (first SL almanac,
   with Ahungalle Gurunnanse), **1854/1855** (own Epa Litha), and a sibling note says **1857
   / "Don Pilip De Silva Apa"** ([Daily News](https://archives.dailynews.lk/2004/03/09/fea07.html);
   [PublicWorks](https://www.publicworks.store/post/how-an-editorial-decision-altered-a-600-year-old-festival)).
   Use "**mid-1850s, Don Philip Epa Appuhamy**" and don't over-pin the year.
2. **Is the traditional SL almanac ayanamsa *bit-identical* to modern Lahiri?** Modern SL
   software uses Lahiri, and the New Year is described as sidereal-Lahiri; but traditional
   *litha* makers historically ran **siddhantic (Surya Siddhanta / Grahalaghava) algorithms**
   whose implied ayanamsa can differ from Lahiri by arc-minutes. I found **no source pinning
   a distinct "Sri Lankan ayanamsa" value** — treat "SL = Lahiri" as true for the app but
   flag that a scanned *litha* may differ slightly at boundaries. Needs a primary-source
   confirmation.
3. **State committee status.** The official committee was **dissolved in 2024** and
   re-convened ad hoc for 2026; there is no guarantee of a stable annual body going forward
   ([Sunday Times](https://www.sundaytimes.lk/240324/news/only-time-will-tell-if-official-and-dissenting-seers-sort-out-auspicious-day-553029.html)).
4. **Committee founding year (1993)** rests on a single secondary source
   ([PublicWorks](https://www.publicworks.store/post/how-an-editorial-decision-altered-a-600-year-old-festival)) — treat as approximate.
5. **Porondam #1/#19 overlap.** Lists vary on whether "Dina" and "Nekath" are one factor or
   two, and ordering differs across matching sites; the *set* of 20 is stable, the numbering
   is not ([kendra.lk](https://kendra.lk/horoscopes-matching/)).
6. **lankawisdom.com** returned HTTP 403 to the fetcher; its content here comes from an
   earlier successful fetch and search snippets — re-verify before quoting verbatim.

## Source list

- Daily News archive — Epa Panchanga Litha & Don Philip Epa Appuhamy: https://archives.dailynews.lk/2004/03/09/fea07.html
- Epa Printers (publisher): https://www.epalk.com/book_shop_&_publishers.php
- PublicWorks — "How an editorial decision altered a 600-year-old festival": https://www.publicworks.store/post/how-an-editorial-decision-altered-a-600-year-old-festival
- Ada Derana — Buddha Sasana Ministry statement on New Year auspicious times: https://www.adaderana.lk/news/98199/buddha-sasana-ministry-issues-statement-over-new-year-auspicious-times
- Presidential Secretariat — Nekath Seettuwa presented to President: https://www.presidentsoffice.gov.lk/index.php/2023/04/03/nekath-seettuwa-the-auspicious-times-for-the-new-year-presented-to-the-president/
- Sunday Times — dissenting seers / official auspicious day: https://www.sundaytimes.lk/240324/news/only-time-will-tell-if-official-and-dissenting-seers-sort-out-auspicious-day-553029.html
- Gossip Lanka (2026) — government-approved auspicious times: https://english.gossiplankanews.com/2026/03/the-government-approved-auspicious.html
- Welcome Sri Lanka — Neketh Seetuwa 2026: https://www.welcomesrilanka.com/blog/neketh-seetuwa-sri-lanka-2026
- Makeen Books — Epa Panchanga Litha / Lanka Panchanga Gruhasputha Litha: https://makeenbooks.com/app/book/Epa-Panchanga-Litha-2017-2018-9789554943629/8692240
- M.D. Gunasena — Panchanga Litha: https://mdgunasena.com/product-tag/panchanga-litha/
- Lakpura — Palapala Litha: https://lakpura.com/pages/palapala-litha
- litha.lk: https://litha.lk/
- Lak Handahana software: https://lakhandahana.com
- Sinhala Horoscope generator: https://sinhalahoroscope.com/
- Kapruka Horoscope: https://www.kapruka.com/horescope/horoscopeMainForm.jsp
- Kendra.lk — 20 porondam matching: https://kendra.lk/horoscopes-matching/
- Purahada.lk — 20 porondam: https://purahada.lk/porondam.php
- Porondam.lk: https://porondam.lk/
- lankawisdom.com — Sri Lanka astrology overview: https://lankawisdom.com/astrology.html
- Ceylon History — ancient astronomy/astrology & Ravana Samhita: https://ceylonhistory.com/en/stories/ancient-astronomy/
- Sinhalese New Year — Wikipedia: https://en.wikipedia.org/wiki/Sinhalese_New_Year
- Mesha Sankranti — Wikipedia: https://en.wikipedia.org/wiki/Mesha_Sankranti
- Alibaba party — Tamil/Sinhala New Year solar-transit math: https://party.alibaba.com/newyear/how-is-tamil-new-year-calculated
- WhatIsCalled — planet names in Sinhalese: https://www.whatiscalled.com/planet-names-in-sinhalese/
- Navagraha — Wikipedia: https://en.wikipedia.org/wiki/Navagraha
- Talkpal — Sinhala zodiac terms: https://talkpal.ai/culture/what-are-the-traditional-terms-for-astrological-signs-in-sinhala/
- Lagna — Wikipedia: https://en.wikipedia.org/wiki/Lagna
- Poya — Wikipedia: https://en.wikipedia.org/wiki/Poya
- Brihat Parashara Hora Shastra — Wikipedia: https://en.wikipedia.org/wiki/Brihat_Parashara_Hora_Shastra
- Brihat Jataka — Grokipedia: https://grokipedia.com/page/Brihat_Jataka
- Saravali (Kalyana Varma) — Internet Archive: https://archive.org/details/saravaliofkalyanavarmasanthanamr.astrology_202003_28_Z
- Surya Siddhanta — Wikipedia: https://en.wikipedia.org/wiki/Surya_Siddhanta
- Panchangam — Wikipedia: https://en.wikipedia.org/wiki/Panchangam
- Jagannatha Hora — Lahiri ayanamsa value: https://jagannathhora.com/lahiri-ayanamsa-value/
- Clickastro — Sri Lanka Astrology: https://www.clickastro.com/blog/sri-lanka-astrology/
- Suhada Astrology — Nakath: https://suhadaastrology.lk/blog/auspicious-times-sacred-moments-nakath-sri-lankan-culture

---

## Verification (independent check)

Adversarial re-check of the app-critical NUMERIC claims (2026-07-04). I tried to refute each; the
body's numbers hold up. One definitional refinement and a few caveats below.

### Confirmed
- **Nonagathe / puṇya kālaya = 12 h 48 m, split into two halves of 6 h 24 m, halfway point = dawn of
  the New Year** (§3.4). Confirmed by multiple independent sources describing the Sun-disk crossing the
  Pisces→Aries boundary over 12 h 48 m, first half = work-free Nonagatha, midpoint = New Year dawn.
  ([Sinhalese New Year — Wikipedia](https://en.wikipedia.org/wiki/Sinhalese_New_Year))
- **Ashtakoota = 8 kutas scored out of 36 gunas** and the named 8 (Varna, Vashya, Tara, Yoni, Graha
  Maitri, Gana, Bhakoot, Nadi) (§3.3). Confirmed exactly; point weights 1+2+3+4+5+6+7+8 = 36, Nadi
  highest at 8, typical cut-off 18. ([VedAstro — Ashtakoota](https://vedastro.org/blog/8-Pillars-Marriage-Ashtakoota-System.html))
- **Vimshottari dasha = 120-year cycle** and **27 nakshatra × 13°20′ each** (= 360°) (§3.1). Confirmed;
  "Vimshottari" literally denotes 120, each nakshatra spans exactly 13°20′00″. ([Vimshottari — Jagannatha Hora](https://jagannathhora.com/mahadasha/))
- **12 rasi × 30° each** (§2.3, §3.1). Confirmed (trivially, 12 × 30 = 360).
- **System = sidereal (nirayana) on Lahiri / Chitrapaksha ayanamsa** (§3.1). Confirmed as the ayanamsa
  in modern Indian/Sri Lankan software use.
- **King Dutugemunu 161–137 BCE** (§1.4). Confirmed by multiple Sri Lankan history sources and Wikipedia.

### Corrected / refined (app-critical, arc-second scope)
- **"Lahiri / Chitrapaksha — Spica (Chitra) fixed at 0° Libra sidereal" (intro & §3.1) conflates two
  ayanamsas.** Fixing Spica *exactly* at 180° (0° Libra) is the definition of **true Chitrapaksha**.
  The **official Lahiri** ayanamsa (from the Indian Calendar Reform Committee, base value 23°15′00″ at
  1956-03-21, later reduced by ~5.8″ to match the Indian Astronomical Ephemeris) only *approximated*
  Spica=180° and has since drifted, so today it does **not** hold Spica exactly at 0° Libra — the two
  differ by arc-seconds and the gap grows over time. For prose this is fine, but for the app's
  arc-second longitude work, "Spica at 0° Libra" describes true Chitrapaksha, not the official-Lahiri
  number an Indian/SL ephemeris actually outputs. This sharpens the note's own Uncertainty #2. Current
  Lahiri value ≈ 24°11′ (2026). ([True Chitrapaksha vs Lahiri — APA](https://www.apa-software.com/True%20Chitrapaksha%20Lahiri%20Ayanamsha.html); [Ayanāṃśa — Wikipedia](https://en.wikipedia.org/wiki/Ayan%C4%81%E1%B9%83%C5%9Ba))

### Unverifiable (left as the note already flags)
- **State/Nakath Committee "established 1993"** (§1.1) rests on a single secondary source; not
  independently corroborated — the note already flags this (Uncertainty #4).
- **Epa "first SL almanac 1853 / own Litha 1854–55"** vs the 1857 sibling-note figure (§1.2) — the note
  already flags the 1853–1857 window as unsettled (Uncertainty #1); not resolvable to a single date.
- **20-porondam factor list/numbering** (§2.5) — the *count* of 20 (10 core + 10) is consistently
  reported by SL matching sites, but per-factor numbering varies, as the note already flags
  (Uncertainty #5).

Overall: numeric core is sound; the only substantive fix is the true-Chitrapaksha-vs-official-Lahiri
distinction, which matters only at the arc-second level the app targets.
