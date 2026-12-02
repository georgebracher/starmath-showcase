# Bhava — the twelve houses

The **bhava** (Sanskrit *bhāva*, "state of being"; Sinhala **භාවය** *bhāvaya*) are the twelve
"houses" of the chart — the life-area grid that planetary positions are read *through*.
A rasi says *where* a graha is on the zodiac; a bhava says *what part of the native's life*
that placement talks about. Sinhala usage for "house" is **භාවය** (*bhāvaya*), attested in
Sri Lankan practice ([Lanka Wisdom](https://lankawisdom.com/astrology.html)); the chart the
houses live in is the **කේන්දරය** (*kendaraya*) or **හඳහන** (*han̆dahana*) — see the
glossary in `sources-and-sinhala.md`, including the **kendaraya ≠ kendra trap** (Sinhala
*kendaraya* = the whole horoscope; Sanskrit *kendra* = the angular houses 1/4/7/10).

This note covers: how houses are computed (whole-sign as the default, with the equal and
Sripati variants flagged), the twelve houses' names/significations, the house
classifications (kendra, trikona, dusthana, upachaya, maraka, etc.), house karakas, how a
"Saturn in the 7th" statement is actually read, and the graha-friendship layer that
house-lord judgements need. Sign definitions, boundaries and rulerships live in `rasi.md`;
graha dignities and the canonical maitri table live in `navagraha.md`; lagna/ascendant
computation and the ayanamsa live in `sidereal-lahiri.md`.

---

## 1. How houses are computed — whole-sign default (APP-CRITICAL)

### 1.1 The whole-sign rule

The classical Jyotisha default identifies each bhava with one whole rasi: **the sign
containing the lagna (ascendant) degree is the 1st house — all 30° of it — the next sign
is the 2nd house, and so on through all twelve**
([Jagannath Hora — Bhava Chalit vs Rashi chart](https://jagannathhora.com/bhava-chalit-vs-rashi-chart-explained/)).
A planet's house depends only on which sign it occupies, never on its degree within the
sign. This is the system the rasi (D1) chart uses in North Indian, South Indian, East
Indian and Sri Lankan display styles alike
([Jagannath Hora](https://jagannathhora.com/bhava-chalit-vs-rashi-chart-explained/)).

```
lagna_rasi  = floor(sidereal_asc_longitude / 30)          (0 = Mesha … 11 = Meena)
planet_rasi = floor(sidereal_planet_longitude / 30)
house       = ((planet_rasi − lagna_rasi) mod 12) + 1      (1 … 12)
```

Everything downstream (lordships, kendra/trikona tests, yoga detection in
`conjunctions-aspects-yogas.md`) keys off this whole-sign house number. Houses can also be
counted **from the Moon** (Chandra Lagna) — Sri Lankan practice is Moon-forward
([Lanka Wisdom](https://lankawisdom.com/astrology.html)), and yogas like Gaja Kesari are
defined from the Moon — but the same `mod 12` counting applies, just with a different
reference sign.

### 1.2 Sri Lankan practice — whole-sign confirmed

Sri Lankan sources describe exactly the whole-sign scheme:

- "All bhava places have zodiac signs which are started from Lagna, and houses are counted
  as anti-clockwise" — i.e. house 1 = the lagna's sign, then one sign per house
  ([Vidasa Astro — Sri Lanka astrology](https://astro.vidasasl.com/sri-lanka-astrology-sinhala-horoscope-reading/)).
- Whole-sign houses (one sign = one house) are the norm in Sri Lankan traditional
  astrology ([Next Travel Sri Lanka](https://nexttravelsrilanka.com/sri-lankan-astrology/)),
  as already noted in `rasi.md`.
- The printed **kendaraya** is a square of **12 boxes (කොටු 12)**, one per sign, with the
  lagna's box marked **"ල"** (or "L"); the lagna is "the rasi rising on the eastern horizon
  at the moment of birth" ([Lanka Handahana — how to read a horoscope](https://lankahandahana.com/articles/how-to-read-horoscope)).
  Each box is simultaneously a sign and a house — only a whole-sign system allows that.

No Sri Lankan source surveyed describes computing intermediate house cusps (bhava madhya /
chalit) as part of ordinary kendaraya reading; the surveyed Sri Lankan computer-astrology
write-up computes the lagna longitude and assigns rasi-based positions without any cusp
machinery ([lagnapalapala — mathematical background of Sri Lankan computer astrology](http://lagnapalapala20188.blogspot.com/2011/11/mathematical-background-of-computer.html)).
**App default: whole-sign from the lagna sign.**

> **Flag — not an exhaustive survey.** Individual Sri Lankan astrologers influenced by
> North Indian or KP methods may use chalit/Placidus cusps; the claim here is that the
> traditional and mainstream Sri Lankan default is whole-sign, not that no practitioner
> ever uses anything else.

### 1.3 The variants the app should know about (but not default to)

| System | How it works | Who uses it |
|---|---|---|
| **Whole-sign (rasi = bhava)** | Lagna's sign = house 1, one sign per house | Classical default, all regional chart styles, Sri Lankan kendaraya ([Jagannath Hora](https://jagannathhora.com/bhava-chalit-vs-rashi-chart-explained/); [Vidasa Astro](https://astro.vidasasl.com/sri-lanka-astrology-sinhala-horoscope-reading/)) |
| **Equal (sama bhava)** | Each house exactly 30°, with the **ascendant degree as the midpoint** of house 1 (not its start, as in Western equal-house) | One of the two traditional chalit constructions ([PanchangBodh — Bhava Chalit calculator](https://panchangbodh.com/bhava-chalit-chart)) |
| **Sripati (Śrīpati Paddhati)** | Compute **Porphyry** cusps (trisect each quadrant between asc–IC–desc–MC), then treat each cusp as the **middle (bhava madhya)** of its house; the house boundary (**bhava sandhi**) is the midpoint between successive cusps | The classical Indian *unequal* house system, used for **bhava chalit** charts and strength work, mainly in North Indian practice ([Astrodienst — house systems](https://www.astro.com/cgi/h.cgi?f=gch&h=gch_h22&lang=e); [Jyotish Bootcamp — Bhava Chalit intro](https://jyotishbootcamp.substack.com/p/w10-1-bhava-chalit-intro)) |
| **Placidus (KP)** | Time-based unequal cusps; **Krishnamurti Paddhati** uses Placidus cusps as its primary house reference | KP followers only — a distinct modern school, not traditional Sri Lankan practice ([Jagannath Hora](https://jagannathhora.com/bhava-chalit-vs-rashi-chart-explained/)) |

Division of labour, per standard doctrine: use the **whole-sign rasi chart** for sign-based
analysis — dignity, aspects, sign exchanges, classical yogas — and consult a **chalit**
chart (Sripati or equal) only for planets sitting near a sign boundary, where cusp-based
house assignment may differ
([Jagannath Hora](https://jagannathhora.com/bhava-chalit-vs-rashi-chart-explained/)).
For a beginner-facing app, whole-sign everywhere is both traditional and dramatically
simpler; if a chalit view is ever added, label it as a secondary lens.

---

## 2. The twelve houses — master table

Sanskrit names are the classical BPHS set with common alternates
([Jagannath Hora — 12 houses](https://jagannathhora.com/houses/);
[astrosutras — house significations in BPHS / Uttara Kalamrita / Phaladeepika](https://astrosutras.in/index.php/2025/02/27/signification-of-housesbrihat-parashara-hora-shastra-bphs-uttara-kalamrita-and-phal-deepika/)).
Sinhala forms marked ✓ are directly attested in Sri Lankan sources; the rest are the same
Sanskrit words used as tatsama, or the plain ordinal (දෙවැනි භාවය "2nd bhava" etc.), which
is how Sri Lankan articles commonly name them
([Kaladasava — භාව දොළහ](https://www.kaladasava.com/භාව-දොළහෙන්-කියවෙන-ඔබේ-යහ/);
[Lanka Handahana](https://lankahandahana.com/articles/how-to-read-horoscope)).

| # | Sanskrit name(s) | Sinhala (attested ✓) | Core significations | Karaka | Classes |
|---|------------------|----------------------|---------------------|--------|---------|
| 1 | **Tanu** (body), Lagna | තනු භාවය ✓ / ලග්න භාවය ✓ | Self, body, appearance, character, vitality, overall life direction | Sun | Kendra + Trikona |
| 2 | **Dhana** (wealth) | ධන භාවය ✓ | Wealth, accumulated money, family, speech, food, face | Jupiter | Panapara, **Maraka** |
| 3 | **Sahaja / Bhratru** (siblings) | සහෝදර/තුන්වැනි භාවය | Younger siblings, courage, initiative, communication, short journeys, hands | Mars | Upachaya, Trishadaya |
| 4 | **Sukha / Matru / Bandhu** (happiness / mother) | හතරවැනි භාවය ✓ | Mother, home, landed property, vehicles, education (SL usage ✓), inner contentment | Moon | Kendra, Moksha group |
| 5 | **Putra** (children) | පුත්‍ර/පස්වැනි භාවය | Children, intelligence, creativity, romance, *purva-punya* (past-life merit) | Jupiter | Trikona, Panapara |
| 6 | **Ari / Shatru / Roga** (enemies / disease) | හයවැනි භාවය | Enemies, disease, debts, litigation, service, obstacles, competition | Mars, Saturn | **Dusthana**, Upachaya, Trishadaya |
| 7 | **Yuvati / Dara / Kalatra** (spouse) | කලත්‍ර භාවය ✓ | Marriage, spouse, partnerships (business and marital), public dealings, sexuality | Venus | Kendra, **Maraka** |
| 8 | **Randhra / Ayu / Mrityu** (the hidden / longevity / death) | අටවැනි භාවය | Longevity, death and rebirth, inheritance, hidden matters, occult, sudden events | Saturn | **Dusthana**, Panapara, Moksha group |
| 9 | **Dharma / Bhagya / Pitru** (dharma / fortune / father) | නවවැනි භාවය ✓ | Fortune/luck, father, guru, religion, higher learning, pilgrimage, long journeys | Jupiter, Sun | **Trikona** (best house), Apoklima |
| 10 | **Karma / Rajya** (action / rulership) | කර්ම භාවය ✓ | Career, profession, public status, authority, karma (deeds) | Sun, Mercury, Jupiter, Saturn | Kendra, Upachaya |
| 11 | **Labha** (gains) | ලාභ/එකොළොස්වෙන භාවය ✓ | Income, gains, elder siblings, friends, fulfilment of desires | Jupiter | Upachaya, Panapara, Trishadaya |
| 12 | **Vyaya** (loss) | දොළොස්වැනි භාවය ✓ | Expenditure, loss, foreign residence, isolation, sleep, confinement, moksha | Saturn (some add Ketu) | **Dusthana**, Apoklima, Moksha group |

Sinhala attestations: තනු භාවය, ධන භාවය, කලත්‍ර භාවය, කර්ම භාවය and lagna marked "ල" from
[Lanka Handahana](https://lankahandahana.com/articles/how-to-read-horoscope); ලග්න භාවය and
the ordinal series (දෙවැනි … දොළොස්වැනි භාවය), plus per-house significations (1st =
appearance/character/vitality; 4th includes education; 10th = government/state authority;
11th = elder siblings and good friends) from
[Kaladasava](https://www.kaladasava.com/භාව-දොළහෙන්-කියවෙන-ඔබේ-යහ/); the house lord is
called **Bhava Adipathi** (භාවාධිපති) in Sri Lankan usage
([Vidasa Astro](https://astro.vidasasl.com/sri-lanka-astrology-sinhala-horoscope-reading/)).

> **SL nuance — the 4th and education.** Pan-Indian sources split education between the
> 4th (basic learning), 5th (intelligence) and 9th (higher learning); the Sri Lankan
> Kaladasava article files education under the 4th, consistent with the mainstream
> "4th = foundational education" reading. Not a conflict, just emphasis.

### Kalapurusha note

The houses inherit body parts from the Kalapurusha exactly as the signs do (1st = head …
12th = feet); the limb table and its classical-vs-modern variant discussion live in
`rasi.md` — counted from the lagna, house *n* maps to the same limb as sign *n* from Mesha.

---

## 3. House classifications (APP-CRITICAL for interpretation logic)

These groupings drive almost every judgement rule ("kendra lords are powerful",
"dusthana placements afflict", "malefics do well in upachaya", "maraka dasha can kill").

| Class | Houses | Meaning |
|-------|--------|---------|
| **Kendra** (angles; *Vishnu sthana*) | **1, 4, 7, 10** | Pillars of the chart; most powerful placements. Planets here gain strength; kendra lords are auspicious and fundamental ([jyotishvidya — classification of houses](http://jyotishvidya.com/classify.htm)) |
| **Trikona** (trines; *Lakshmi sthana*) | **1, 5, 9** | Dharma houses; auspicious — spirituality, knowledge, goodness, well-being. The 1st is both kendra and trikona, making the lagna (and its lord) the strongest single point ([jyotishvidya](http://jyotishvidya.com/classify.htm); [AstroSight — kendra vs trikona](https://astrosight.ai/houses/kendra-vs-trikona-houses)) |
| **Dusthana / Trika** (evil houses) | **6, 8, 12** | Houses of suffering: disease, debt, enemies (6), death, loss, hidden trouble (8), loss, exile, confinement (12). Planets and lords here are afflicted unless other factors intervene ([jyotishvidya](http://jyotishvidya.com/classify.htm)) |
| **Upachaya** (growing houses) | **3, 6, 10, 11** | "Increasing" houses — results improve with time and effort; **the best placements for natural malefics** (Mars, Saturn, Sun), which fight and win here ([jyotishvidya](http://jyotishvidya.com/classify.htm)) |
| **Trishadaya** | **3, 6, 11** | The malefic subset of the upachayas (desire-driven); their lords are held to be malefic for the chart; greed is the 11th's shadow side ([jyotishvidya](http://jyotishvidya.com/classify.htm)) |
| **Maraka** (killer houses) | **2, 7** | Death-dealing houses — see §3.1 ([jyotishvidya](http://jyotishvidya.com/classify.htm); [Vedicmarga — maraka houses](https://vedicmarga.com/maraka-houses/)) |
| **Panapara** (succedent) | **2, 5, 8, 11** | Middle strength; resource/stability houses ([astrojyoti — kendras, trikonas, panapara, apoklima](https://www.astrojyoti.com/kendras-trikonas-panaparha-and-apoklima-houses.htm)) |
| **Apoklima** (cadent) | **3, 6, 9, 12** | Weakest positional class (the 9th escapes by being a trikona) ([astrojyoti](https://www.astrojyoti.com/kendras-trikonas-panaparha-and-apoklima-houses.htm)) |

Kendra–panapara–apoklima is the positional strength gradient (angular > succedent >
cadent); kendra + trikona lord combinations are the Raja-yoga engine — covered in
`conjunctions-aspects-yogas.md` §7.

### 3.1 Maraka — why 2 and 7 (not 8)

The **8th house is longevity (ayus), not death**; the strength of the 8th and its lord
indicates *long* life ([planetarypositions — 8th house](https://planetarypositions.com/yoga/2022/12/03/8th-house-significations/)).
The killer houses are derived by the **bhavat bhavam** ("house from house") rule that the
12th from any house is its *loss*:

- Houses of longevity: **8th**, and **3rd** (the 8th from the 8th).
- Loss of longevity = the 12th from each: **2nd** (12th from the 3rd) and **7th** (12th
  from the 8th).
- Therefore **2 and 7 are the maraka-sthana**, "marakas (killers) due to their owning 12th
  from 3 and 8 (the houses of longevity)"
  ([jyotishvidya](http://jyotishvidya.com/classify.htm); [Vedicmarga](https://vedicmarga.com/maraka-houses/)).

A **maraka** proper is a *planet*: "the planet or planets that cause death at the end of a
particular life-span; if the assessed life-span is not over they cause accident,
ill-health, poverty and misery"
([Wikipedia — Maraka](https://en.wikipedia.org/wiki/Maraka_(Hindu_astrology))). The
**lords of the 2nd and 7th**, and planets occupying or strongly connected to those houses,
acquire maraka power regardless of natural benefic/malefic status, and typically deliver
during their **dasha/antardasha** ([Vedicmarga](https://vedicmarga.com/maraka-houses/)) —
timing machinery in `dasha-vimshottari.md`.

> **Beginner framing for the app:** "maraka" statements should be softened — classically
> they concern end-of-life timing under an assessed lifespan, and outside that window they
> read as health/finance stress, not doom.

### 3.2 Purushartha groups (the four aims of life)

A complementary 4×3 grouping: each life-aim (*purushartha*) owns a triangle of houses
([vedic-astrology.in — dharma/artha/kama/moksha trikonas](https://vedic-astrology.in/dharma-artha-kama-moksha-trikonas-in-vedic-astrology/)):

| Aim | Houses | Domain |
|-----|--------|--------|
| **Dharma** (purpose/ethics) | 1, 5, 9 | Purpose, merit, fortune — same trio as the trikonas |
| **Artha** (resources) | 2, 6, 10 | Wealth, work, career |
| **Kama** (desire) | 3, 7, 11 | Desire, relationships, gains |
| **Moksha** (liberation) | 4, 8, 12 | Inner life, transformation, release |

This is the cleanest beginner explanation of *why* the twelve houses mean what they mean:
the wheel cycles dharma → artha → kama → moksha three times.

---

## 4. House karakas (bhava karaka)

Each house has one or more **karaka** grahas — permanent significators whose condition is
checked *alongside* the house and its lord (e.g. for marriage: 7th house + 7th lord +
Venus). Standard list
([Sanatan Veda — karakas](https://www.sanatanveda.com/astrology/karakas-or-significators-in-vedic-astrology/);
[Jagannath Hora — houses](https://jagannathhora.com/houses/)):

| House | Karaka | House | Karaka |
|-------|--------|-------|--------|
| 1 | **Sun** | 7 | **Venus** |
| 2 | **Jupiter** | 8 | **Saturn** |
| 3 | **Mars** | 9 | **Jupiter, Sun** |
| 4 | **Moon** | 10 | **Sun, Mercury, Jupiter, Saturn** |
| 5 | **Jupiter** | 11 | **Jupiter** |
| 6 | **Mars, Saturn** | 12 | **Saturn** |

> **Flag — list varies at the margins.** Sources agree on the core (Sun 1, Jupiter
> 2/5/9/11, Mars 3/6, Moon 4, Venus 7, Saturn 6/8/12) but differ on extras: some add
> Mercury to the 3rd (communication), Mercury/Venus/Mars to the 4th (learning, vehicles,
> property), Ketu to the 12th, and give the 10th anywhere from one to four karakas.
> The table above is the widely-taught set; treat additions as school-specific.

**Karako bhavo nashaya** ("the karaka destroys its own house") — a traditional caution
that a karaka *occupying* the very house it signifies can harm that house's results
(e.g. Venus in the 7th, Jupiter in the 5th). Modern teaching heavily qualifies this: a
dignified or benefic karaka in its own house usually *protects* it; the maxim bites mainly
when the karaka is ill-dignified
([AstroSaxena — karaka-nash bhava](https://www.astrosaxena.in/astrology/info/117/karaka-nash-bhava)).
Surface it as a nuance, not a rule.

---

## 5. Reading "Saturn in the 7th" — how planet-in-house statements work

A "graha X in house N" sentence compresses a stack of checks. The reading order the app's
explainer should mirror:

1. **House meaning** — the 7th is marriage, partnership, public dealings (§2).
2. **Planet's nature + karakas** — Saturn: natural malefic; karaka of discipline, delay,
   longevity, labour (see `navagraha.md` §3.7). Malefic in a relationship house →
   heaviness, seriousness, delay pressure on partnerships.
3. **Directional strength (dig bala)** — each graha has one kendra where it is
   directionally strongest: **Jupiter & Mercury in the 1st, Moon & Venus in the 4th,
   Saturn in the 7th, Sun & Mars in the 10th**
   ([Saravali — dig bala](https://saravali.github.io/astrology/bala_dig.html);
   [Astro Solaris — digbala](https://astro-solaris.com/directional-strenghts-of-planets-digbala/)).
   Saturn in the 7th therefore has *maximum* dig bala — the placement is strong, whatever
   else it is. (Planets are weakest opposite their dig-bala house.)
4. **Dignity in the sign** — which rasi is the 7th? Saturn in Libra (exaltation) or
   Capricorn/Aquarius (own) behaves very differently from Saturn in Aries (debilitation);
   degrees and dignity tables in `navagraha.md` §2–4.
5. **Lordship for this lagna** — which houses does the planet *own* from this ascendant?
   For Taurus and Libra lagnas Saturn owns a kendra + trikona pair and is the
   **yogakaraka**, so Saturn-in-the-7th is outright excellent there; for other lagnas its
   agenda differs ([VedicBirth — Saturn in 7th](https://www.vedicbirth.com/blog/saturn-in-7th-house-vedic);
   [Jagannath Hora — Saturn in 7th](https://jagannathhora.com/saturn-in-7th-house-marriage-delay-spouse/)).
   Whether a lord is "well-disposed toward" the houses it connects also uses the
   friendship table (§6).
6. **House classes involved** — the 7th is a kendra (strength) *and* a maraka house
   (§3.1), so Saturn here also picks up maraka duty for late-life timing.
7. **Aspects on and from the planet** — Saturn placed in the 7th throws its 3rd/7th/10th
   drishti onto the 9th, 1st and 4th houses (aspect rules in
   `conjunctions-aspects-yogas.md` §3); benefic aspects *onto* the 7th soften the reading.
8. **Timing** — none of it manifests uniformly; effects concentrate in Saturn's
   dasha/antardasha and major transits (`dasha-vimshottari.md`).

Put together, the traditional verdict on Saturn-in-the-7th is the canonical example of
layered reading: **marriage delayed, not denied** — a later, more serious, often more
durable partnership, with a mature or older spouse; harshest when Saturn is ill-dignified,
excellent for Venus-ruled lagnas
([VedicBirth](https://www.vedicbirth.com/blog/saturn-in-7th-house-vedic);
[Jagannath Hora](https://jagannathhora.com/saturn-in-7th-house-marriage-delay-spouse/)).
The app should never emit "Saturn in 7th = bad marriage"; it should emit the layers.

> **Cross-link (porondam):** the marriage-affliction rule Sri Lankans actually screen for
> is **kuja/mangala dosha** — Mars in houses 1/2/4/7/8/12 from the lagna — covered with
> its cancellations in `porondam.md`.

---

## 6. Graha maitri — the friendship layer for house-lord judgements

Judging a house requires knowing how its **lord** gets on with the sign-lord of wherever
it sits (a lord in a friend's sign supports its houses; in an enemy's sign it struggles).
The **canonical naisargika (permanent) friendship table lives in `navagraha.md` §7** — it
is reproduced compactly here because house-lord logic consumes it constantly
([vedicka — planetary friendship & enmity](https://vedicka.com/planetary-friendship-enmity/);
[prokerala — planet relationships](https://www.prokerala.com/astrology/planet-relationship.php)):

| Graha | Friends (mitra) | Neutral (sama) | Enemies (śatru) |
|-------|-----------------|----------------|-----------------|
| Sun (Ravi) | Moon, Mars, Jupiter | Mercury | Venus, Saturn |
| Moon (Chandra) | Sun, Mercury | Mars, Jupiter, Venus, Saturn | *(none)* |
| Mars (Kuja) | Sun, Moon, Jupiter | Venus, Saturn | Mercury |
| Mercury (Budha) | Sun, Venus | Mars, Jupiter, Saturn | Moon |
| Jupiter (Guru) | Sun, Moon, Mars | Saturn | Mercury, Venus |
| Venus (Sikuru) | Mercury, Saturn | Mars, Jupiter | Sun, Moon |
| Saturn (Senasuru) | Mercury, Venus | Jupiter | Sun, Moon, Mars |

Key properties (details and derivation in `navagraha.md` §7): relationships are **not
symmetric**; the Moon has no natural enemy; Rāhu/Ketu are outside the classical
seven-graha table and any assignments for them are non-canonical.

**Two refinements the engine may add later:**

- **Tatkalika (temporal) maitri** — in a given chart, planets sitting in the 2nd, 3rd,
  4th, 10th, 11th or 12th sign *from* a planet are its temporary friends; all others are
  temporary enemies ([vedicka](https://vedicka.com/planetary-friendship-enmity/)).
- **Panchadha (five-fold, compound) maitri** — combine permanent + temporal:
  friend+friend = *adhi-mitra* (great friend), friend+neutral = friend, friend+enemy =
  neutral, neutral+enemy = enemy, enemy+enemy = *adhi-śatru* (bitter enemy)
  ([vedicka](https://vedicka.com/planetary-friendship-enmity/)). This compound value is
  what fine-grained dignity scoring (and Shadbala) actually uses; whole-sign house
  narration can start with the naisargika table alone.

---

## 7. Sri Lanka specifics — summary

- **System:** identical Parāśari doctrine — houses, classifications, karakas and maitri
  carry over from BPHS unchanged, like everything else in Sinhala Jyotisha (see
  `sources-and-sinhala.md` Part 1.4).
- **House system:** whole-sign from the lagna, in a 12-box kendaraya with the lagna box
  marked ල; houses counted anti-clockwise
  ([Vidasa Astro](https://astro.vidasasl.com/sri-lanka-astrology-sinhala-horoscope-reading/);
  [Lanka Handahana](https://lankahandahana.com/articles/how-to-read-horoscope)).
- **Vocabulary:** භාවය *bhāvaya* (house), භාවාධිපති *Bhava Adipathi* (house lord), and
  Sanskrit-tatsama house names (තනු, ධන, කලත්‍ර, කර්ම…) alongside plain ordinals
  (දෙවැනි භාවය). The whole chart is කේන්දරය *kendaraya* — never confuse with *kendra*
  (houses 1/4/7/10).
- **Emphasis:** Moon-sign (Chandra Lagna) counting is prominent; marriage screening uses
  the 7th house, kuja dosha houses and the porondam system (`porondam.md`); the 2nd/4th/7th
  are singled out for marriage-life matters by Sri Lankan writers
  ([Vidasa Astro](https://astro.vidasasl.com/sri-lanka-astrology-sinhala-horoscope-reading/)).

---

## 8. Uncertainties / flags

1. **Whole-sign default for Sri Lanka** rests on consistent but *informal* sources
   (practitioner sites, chart-layout descriptions). No academic survey of Sri Lankan
   astrologers' house methods was found. Confidence is high (the 12-box sign-per-box
   kendaraya format forces it) but a primary Sinhala textbook citation would be better —
   flag for a future pass.
2. **Sinhala per-house names:** only තනු/ධන/කලත්‍ර/කර්ම/ලග්න භාවය plus the ordinals were
   directly attested online; the remaining Sanskrit names (සහජ, පුත්‍ර, රිපු/සතුරු…) are
   standard tatsama vocabulary but were not independently verified per-house. Use ordinals
   + English in the UI, Sanskrit names as secondary.
3. **Karaka list margins** (3rd/4th/10th/12th extras) vary by school — §4 flag. The core
   set is safe.
4. **Maraka wording:** one aggregator search result claimed "2nd and 8th" are maraka —
   this is **wrong** (conflating the 8th's longevity role); classical sources are
   unambiguous that the maraka-sthana are **2 and 7**
   ([jyotishvidya](http://jyotishvidya.com/classify.htm);
   [Vedicmarga](https://vedicmarga.com/maraka-houses/)). Hard-code 2/7.
5. **Equal-house definition trap:** Vedic "equal bhava" places the ascendant degree at the
   *midpoint* of house 1; Western equal-house places it at the *start*. If the app ever
   implements it, do not import a Western equal-house routine unmodified
   ([PanchangBodh](https://panchangbodh.com/bhava-chalit-chart)).
6. **Trishadaya lords malefic** (3/6/11) is a lordship rule with school-level nuance
   (especially the 11th); presented here as the classical position, soften in UI copy.

---

## Sources

- [Jagannath Hora — Bhava Chalit vs Rashi chart](https://jagannathhora.com/bhava-chalit-vs-rashi-chart-explained/) — whole-sign D1 definition, chalit/Sripati/Placidus usage
- [Jagannath Hora — 12 Houses (Bhavas)](https://jagannathhora.com/houses/) — Sanskrit names, significations, karakas, classifications
- [astrosutras — Signification of houses in BPHS / Uttara Kalamrita / Phaladeepika](https://astrosutras.in/index.php/2025/02/27/signification-of-housesbrihat-parashara-hora-shastra-bphs-uttara-kalamrita-and-phal-deepika/) — classical signification lists
- [jyotishvidya — Classification of Houses](http://jyotishvidya.com/classify.htm) — kendra/trikona/dusthana/upachaya/trishadaya/maraka with derivations
- [AstroSight — Kendra vs Trikona](https://astrosight.ai/houses/kendra-vs-trikona-houses) — Lakshmi/Vishnu sthana framing
- [astrojyoti — Kendras, Trikonas, Panapara and Apoklima](https://www.astrojyoti.com/kendras-trikonas-panaparha-and-apoklima-houses.htm) — succedent/cadent classes
- [Vedicmarga — Maraka Houses](https://vedicmarga.com/maraka-houses/) — 2/7 derivation via 12th-from-longevity, maraka lords in dasha
- [Wikipedia — Maraka (Hindu astrology)](https://en.wikipedia.org/wiki/Maraka_(Hindu_astrology)) — maraka definition
- [planetarypositions — 8th house significations](https://planetarypositions.com/yoga/2022/12/03/8th-house-significations/) — 8th = longevity not death
- [vedic-astrology.in — Dharma/Artha/Kama/Moksha trikonas](https://vedic-astrology.in/dharma-artha-kama-moksha-trikonas-in-vedic-astrology/) — purushartha house groups
- [Sanatan Veda — Karakas or significators](https://www.sanatanveda.com/astrology/karakas-or-significators-in-vedic-astrology/) — house-karaka list
- [AstroSaxena — Karaka-Nash Bhava](https://www.astrosaxena.in/astrology/info/117/karaka-nash-bhava) — karako bhavo nashaya nuance
- [Saravali — Dig Bala](https://saravali.github.io/astrology/bala_dig.html) — directional strength table
- [Astro Solaris — Digbala](https://astro-solaris.com/directional-strenghts-of-planets-digbala/) — digbala effects
- [VedicBirth — Saturn in 7th house](https://www.vedicbirth.com/blog/saturn-in-7th-house-vedic) — delay-not-denial, digbala, lagna-dependence
- [Jagannath Hora — Saturn in 7th house](https://jagannathhora.com/saturn-in-7th-house-marriage-delay-spouse/) — ascendant-wise Saturn-in-7th analysis
- [vedicka — Planetary Friendship & Enmity](https://vedicka.com/planetary-friendship-enmity/) — naisargika/tatkalika/panchadha maitri
- [prokerala — Planet relationships](https://www.prokerala.com/astrology/planet-relationship.php) — maitri cross-check
- [PanchangBodh — Bhava Chalit calculator](https://panchangbodh.com/bhava-chalit-chart) — equal-house (asc-as-midpoint) and Sripati chalit
- [Astrodienst — House systems](https://www.astro.com/cgi/h.cgi?f=gch&h=gch_h22&lang=e) — Sripati = Porphyry cusps as house midpoints
- [Jyotish Bootcamp — Bhava Chalit intro](https://jyotishbootcamp.substack.com/p/w10-1-bhava-chalit-intro) — Sripati sandhi/madhya construction
- **Sri Lanka:** [Vidasa Astro — Sri Lanka astrology & Sinhala horoscope reading](https://astro.vidasasl.com/sri-lanka-astrology-sinhala-horoscope-reading/) · [Lanka Handahana — how to read a horoscope](https://lankahandahana.com/articles/how-to-read-horoscope) · [Kaladasava — භාව දොළහ](https://www.kaladasava.com/භාව-දොළහෙන්-කියවෙන-ඔබේ-යහ/) · [Lanka Wisdom — astrology](https://lankawisdom.com/astrology.html) · [Next Travel Sri Lanka — Sri Lankan astrology](https://nexttravelsrilanka.com/sri-lankan-astrology/) · [lagnapalapala — SL computer astrology math](http://lagnapalapala20188.blogspot.com/2011/11/mathematical-background-of-computer.html)

---

## Verification (independent check)

Adversarial fact-check performed 2026-07-04 against sources independent of those cited above.
Method: attempted refutation of each app-critical numeric/structural claim, not re-confirmation
from the same citations.

### Confirmed (refutation attempts failed)

1. **Whole-sign formula (§1.1)** — `house = ((planet_rasi − lagna_rasi) mod 12) + 1` is
   arithmetically correct for whole-sign counting; verified by hand against sample cases
   (lagna Mesha + planet Meena → 12; lagna Meena + planet Mesha → 2).
2. **House classifications (§3)** — kendra 1/4/7/10, trikona 1/5/9, dusthana/trika 6/8/12,
   upachaya 3/6/10/11, trishadaya 3/6/11, panapara 2/5/8/11, apoklima 3/6/9/12 all confirmed
   by independent sources ([Astronethra — classification of houses](https://www.astronethra.com/post/classification-of-houses);
   [BP Lama — BPHS ch. 7 house classes](https://barbarapijan.com/bpa/Bhava/1bhava_BPHSch7_upachaya_panaphara_apoklima.htm);
   [Indian Astrology Software blog — upachaya](https://blog.indianastrologysoftware.com/types-of-houses-upachaya-house/)).
3. **Maraka = 2 and 7, derivation via 12th-from-longevity (§3.1)** — independently confirmed:
   2nd = 12th from the 3rd, 7th = 12th from the 8th, both longevity houses; 8th = longevity not
   death; maraka lords deliver in dasha/antardasha near assessed end of life
   ([AstroSaxena — maraka houses/planets](https://www.astrosaxena.com/articles/MarakaHousesPlanets);
   [Nipun Joshi — maraka houses](https://www.njshivoham.com/maraka-houses-the-killer-houses-in-your-astrological-chart/);
   [Light on Vedic Astrology — marakas](https://www.lightonvedicastrology.com/blog/marakas-the-death-inflicting-houses)).
4. **Naisargika maitri table (§6)** — verified cell-by-cell against
   [Hindu Blog — naisargik maitri](https://www.hindu-blog.com/2019/06/naisargik-maitri-in-hindu-astrology.html)
   and the prokerala Jupiter row, AND re-derived from the BPHS moolatrikona rule (friends =
   lords of 2/4/5/8/9/12 from moolatrikona + exaltation lord; enemies = lords of 3/6/7/10/11;
   both lists → neutral) for the Mars and Mercury rows. All 7 rows match, including the
   asymmetries (Moon has no enemies) and Jupiter's enemies being Mercury AND Venus.
5. **Dig bala houses (§5.3)** — Jupiter+Mercury 1st, Moon+Venus 4th, Saturn 7th, Sun+Mars 10th
   confirmed by multiple independent sources
   ([astrosutras — dig bala](https://astrosutras.in/index.php/2025/03/04/dig-bala-directional-strength-detailed-explanation/);
   [RVA — directional strength](https://www.rahasyavedicastrology.com/planets-directional-strength/)).
6. **Sripati = Porphyry cusps treated as bhava madhya (§1.3)** — confirmed: Sripati computes
   Porphyry (quadrant-trisection) cusps and places them at the *middle* of each house, unlike
   Placidus/Western usage where the cusp starts the house
   ([Karmic Rhythms — house systems](https://karmicrhythms.com/the-enigma-of-the-house-systems/);
   [Skyscript forum — Indian house systems](https://www.skyscript.co.uk/forums/viewtopic.php?t=7598)).
7. **Tatkalika maitri houses (§6)** — 2/3/4/10/11/12 from the planet = temporary friends,
   confirmed (prokerala states it as the equivalent pair form 2↔12, 3↔11, 4↔10).
8. **Purushartha groups (§3.2)**, **Saturn-in-7th drishti landing on 9/1/4 (§5.7)** and
   **kuja dosha house list 1/2/4/7/8/12 (§5 cross-link)** — arithmetic and standard lists check out.

### Corrections

None. No numeric or structural claim required correction.

### Caveats found during checking (not corrections)

- **prokerala citation quality (§6):** when fetched for this check, prokerala's rendered
  maitri table returned Mars/Mercury rows inconsistent with BPHS (e.g. Mars enemy = Venus)
  — possibly a page/parse artifact, but it means prokerala is a *weak* cross-check citation.
  The table's authority should rest on the BPHS derivation rule and the matching independent
  sources, not on prokerala. The table itself in §6 is correct as written.
- **Vedic equal-house midpoint convention (§1.3, flag 5):** the asc-as-midpoint description is
  supported by the cited PanchangBodh page and other chalit-calculator sources
  ([ShreeKundli — bhava lagna/midpoints](https://www.shreekundli.com/vedic-astrology/special-lagnas/bhava-lagna)),
  but the wild also contains Indian sources defining "equal house" with the ascendant at the
  *start* of house 1. Both constructions circulate under the "equal" label in Indian usage.
  The file's existing trap-warning stands; if equal-house is ever implemented, verify which
  convention the chosen reference implementation uses rather than assuming either.
