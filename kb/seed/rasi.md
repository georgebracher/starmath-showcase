# Rasi — the twelve signs

The **rasi** (රාශි, Sanskrit *rāśi*, "heap/sign") are the twelve 30-degree divisions of
the ecliptic. In Sri Lankan traditional astrology (**Sinhala Jyotisha / ජ්‍යෝතිෂ්‍ය**,
sometimes bundled with *nekath* / නැකත් timing practice) the rasi are **sidereal
(nirayana / නිරයන)**, measured against the fixed stars using the **Lahiri (Chitra Paksha)
ayanamsa**, not the tropical (sayana) zodiac of Western astrology. This is the same
sidereal framework as pan-Indian Vedic astrology; the differences are in local
terminology, house method, and downstream timing practice rather than in the sign
definitions themselves.

Each rasi spans **exactly 30°**, so the twelve of them tile the full 360° of the ecliptic
with no gaps or overlaps. A body's rasi is found from its **sidereal longitude**:

```
sidereal_longitude = tropical_longitude − ayanamsa   (mod 360)
rasi_index         = floor(sidereal_longitude / 30)   (0 = Mesha … 11 = Meena)
```

For app context, the Lahiri ayanamsa at 1 Jan 2026 is **24° 07′ 47″** and grows ~50″/year
([Jagannatha Hora](https://jagannathhora.com/lahiri-ayanamsa-value/)); the exact ayanamsa
model belongs to the separate ayanamsa note. **The rasi boundaries below are fixed exact
multiples of 30° in the sidereal frame** — the ayanamsa only shifts where a planet's
tropical longitude lands, never the boundaries themselves.

---

## Master table — names

| # | Sinhala | Romanized (Sinhala) | Sanskrit (IAST) | English | Symbol / animal |
|---|---------|---------------------|-----------------|---------|-----------------|
| 1 | මේෂ | Mesha | Meṣa | Aries | Ram |
| 2 | වෘෂභ | Vrushabha (Wrushabha) | Vṛṣabha | Taurus | Bull |
| 3 | මිථුන | Mithuna | Mithuna | Gemini | Twins / couple |
| 4 | කටක | Kataka | Karka / Karkaṭa | Cancer | Crab |
| 5 | සිංහ | Sinha (Simha) | Siṃha | Leo | Lion |
| 6 | කන්‍යා | Kanya | Kanyā | Virgo | Maiden |
| 7 | තුලා | Thula (Tula) | Tulā | Libra | Scales / balance |
| 8 | වෘශ්චික | Vrushchika (Wrushchika) | Vṛścika | Scorpio | Scorpion |
| 9 | ධනු | Dhanu | Dhanus / Dhanu | Sagittarius | Bow / archer |
| 10 | මකර | Makara | Makara | Capricorn | Sea-goat (makara) |
| 11 | කුම්භ | Kumbha | Kumbha | Aquarius | Pot / water-bearer |
| 12 | මීන | Meena | Mīna | Pisces | Fishes |

Sinhala sign names are Sanskrit tatsama borrowings and are used directly in Sri Lankan
horoscopes ([Talkpal — Sinhala zodiac terms](https://talkpal.ai/culture/what-are-the-traditional-terms-for-astrological-signs-in-sinhala/);
[Next Travel Sri Lanka — Sri Lankan astrology](https://nexttravelsrilanka.com/sri-lankan-astrology/)).
In practice the sign is often spoken with **ලග්නය** (*lagnaya*, "ascendant/sign"),
e.g. *Mesha Lagnaya*, and the sign as a zodiac division is **රාශිය** (*rāśiya*)
([Kaladasava — Sri Lankan astrology portal](https://www.kaladasava.com/)).

> **Naming caution for the app:** general Sinhala dictionaries mistranslate the sign
> *labels* literally — e.g. Cancer as පිළිකාව (*piḷikāva*, "a tumour") and Taurus as ටෝරස්
> (a bare transliteration of "Taurus")
> ([Learn Entry vocabulary](https://www.learnentry.com/english-sinhala/vocabulary/zodiac-in-sinhala/)).
> These are **wrong for astrology**. The correct astrological term for Cancer is **කටක
> (Kataka)**, also written **කර්කටක (Karkaṭaka)**; never *piḷikāva*.

---

## Sidereal boundaries (0–360°) — APP-CRITICAL

Boundaries are **half-open**: a sign owns its start degree and runs up to (but not
including) the next sign's start, i.e. `start ≤ λ < end`. 0° = the start of Mesha = the
sidereal First Point of Aries (fixed against the stars; Spica/Chitra anchored near 180°00′,
i.e. 0° sidereal Libra, under Lahiri).

| # | Sign | Start (°) | End (°) | Span |
|---|------|-----------|---------|------|
| 1 | Mesha (Aries) | 0 | 30 | 30° |
| 2 | Vrushabha (Taurus) | 30 | 60 | 30° |
| 3 | Mithuna (Gemini) | 60 | 90 | 30° |
| 4 | Kataka (Cancer) | 90 | 120 | 30° |
| 5 | Sinha (Leo) | 120 | 150 | 30° |
| 6 | Kanya (Virgo) | 150 | 180 | 30° |
| 7 | Thula (Libra) | 180 | 210 | 30° |
| 8 | Vrushchika (Scorpio) | 210 | 240 | 30° |
| 9 | Dhanu (Sagittarius) | 240 | 270 | 30° |
| 10 | Makara (Capricorn) | 270 | 300 | 30° |
| 11 | Kumbha (Aquarius) | 300 | 330 | 30° |
| 12 | Meena (Pisces) | 330 | 360 | 30° |

The 30° figure and the 12-fold division are canonical in
[Brihat Parashara Hora Shastra](https://archive.org/stream/brihatparasarahorashastrabyr.santhanam/Brihat%20Par%C4%81%C5%9Bara%20Hor%C4%81%20%C5%9Ah%C4%81stra%20By%20R.%20Santhanam_djvu.txt),
the base text for both Indian and Sri Lankan sidereal practice. Sri Lankan almanacs
publish planetary longitudes as *nirayana* positions on exactly this grid
([AstroValue — Sri Lanka sidereal/nirayana positions](https://www.astrovalue.com/planetary-positions/sri-lanka)).

---

## Rulership (adhipati / අධිපති)

Classical (traditional) rulerships — the outer planets Uranus/Neptune/Pluto are **not**
used as sign lords in Jyotisha. Two signs share each of the five star-planets (Mars, Mercury,
Jupiter, Venus, Saturn); the Sun and Moon rule one each.

| # | Sign | Ruling planet (English) | Sanskrit | Sinhala (spoken) |
|---|------|-------------------------|----------|------------------|
| 1 | Mesha | Mars | Maṅgala / Kuja | කුජ / අඟහරු (Kuja / Angaharu) |
| 2 | Vrushabha | Venus | Śukra | සිකුරු (Sikuru) |
| 3 | Mithuna | Mercury | Budha | බුධ (Budha) |
| 4 | Kataka | Moon | Candra | සඳු / චන්ද්‍ර (Sandu / Chandra) |
| 5 | Sinha | Sun | Sūrya / Ravi | ඉරු / රවි (Iru / Ravi) |
| 6 | Kanya | Mercury | Budha | බුධ (Budha) |
| 7 | Thula | Venus | Śukra | සිකුරු (Sikuru) |
| 8 | Vrushchika | Mars | Maṅgala / Kuja | කුජ / අඟහරු (Kuja / Angaharu) |
| 9 | Dhanu | Jupiter | Guru / Bṛhaspati | ගුරු / බ්‍රහස්පති (Guru / Brahaspathi) |
| 10 | Makara | Saturn | Śani | සෙනසුරු / ශනි (Senasuru / Shani) |
| 11 | Kumbha | Saturn | Śani | සෙනසුරු / ශනි (Senasuru / Shani) |
| 12 | Meena | Jupiter | Guru / Bṛhaspati | ගුරු / බ්‍රහස්පති (Guru / Brahaspathi) |

Sinhala planet names are confirmed by Sri Lankan sources
([Next Travel Sri Lanka](https://nexttravelsrilanka.com/sri-lankan-astrology/);
[Lanka Wisdom](https://lankawisdom.com/astrology.html)). These same names live inside the
Sinhala weekday names — Irida (Sun/Sunday), Sanduda (Moon/Monday), Angaharuwada
(Mars/Tuesday), Badada (Mercury/Wednesday), Brahaspatinda (Jupiter/Thursday), Sikurada
(Venus/Friday), Senasurada (Saturn/Saturday) — which is a useful Sri-Lanka-specific anchor
that the rulership scheme is culturally live, not just imported.

---

## Element (tattva / භූත)

Each element appears in exactly three signs (a *trikona* / trine, 120° apart). Fixed and
canonical across Indian and Sri Lankan Jyotisha.

| Element | Sanskrit | Sinhala | Signs |
|---------|----------|---------|-------|
| Fire | Agni | ගිනි (gini) | Mesha, Sinha, Dhanu |
| Earth | Pṛthvī / Bhūmi | පොළොව (poḷova) | Vrushabha, Kanya, Makara |
| Air | Vāyu | වාතය (vātaya) | Mithuna, Thula, Kumbha |
| Water | Jala / Āpas | ජලය (jalaya) | Kataka, Vrushchika, Meena |

Classical texts pair each element with a humor/temperament (BPHS: fiery = bilious, earthy
= windy, airy = mixed, watery = phlegmatic)
([BPHS](https://archive.org/stream/brihatparasarahorashastrabyr.santhanam/Brihat%20Par%C4%81%C5%9Bara%20Hor%C4%81%20%C5%9Ah%C4%81stra%20By%20R.%20Santhanam_djvu.txt)).

---

## Quality / modality (chara–sthira–dvisvabhava)

The three modalities, one per element within each group of four.

| Quality | Sanskrit | Sinhala | Western equivalent | Signs |
|---------|----------|---------|--------------------|-------|
| Movable | Chara (චර) | චලනය වන | Cardinal | Mesha, Kataka, Thula, Makara |
| Fixed | Sthira (ස්ථිර) | ස්ථිර | Fixed | Vrushabha, Sinha, Vrushchika, Kumbha |
| Dual / common | Dvisvabhava (ද්විස්වභාව) / Ubhaya | ද්විස්වභාව | Mutable | Mithuna, Kanya, Dhanu, Meena |

Movable signs are the 1st/4th/7th/10th from Aries, fixed the 2nd/5th/8th/11th, dual the
3rd/6th/9th/12th — a fixed positional pattern
([BPHS](https://archive.org/stream/brihatparasarahorashastrabyr.santhanam/Brihat%20Par%C4%81%C5%9Bara%20Hor%C4%81%20%C5%9Ah%C4%81stra%20By%20R.%20Santhanam_djvu.txt);
[PocketPandit — movable/fixed/dual](https://blog.pocketpandit.com/fixed-signs-movable-and-dual-signs/)).

---

## Gender (purusha / stri)

Odd signs are male, even signs are female — a strict alternation from Mesha
([BPHS](https://archive.org/stream/brihatparasarahorashastrabyr.santhanam/Brihat%20Par%C4%81%C5%9Bara%20Hor%C4%81%20%C5%9Ah%C4%81stra%20By%20R.%20Santhanam_djvu.txt)).

| Gender | Sanskrit | Sinhala | Signs |
|--------|----------|---------|-------|
| Male | Puruṣa | පුරුෂ (puruṣa) | Mesha, Mithuna, Sinha, Thula, Dhanu, Kumbha |
| Female | Strī | ස්ත්‍රී (strī) | Vrushabha, Kataka, Kanya, Vrushchika, Makara, Meena |

---

## Body parts — Kalapurusha (කාලපුරුෂ)

The zodiac is mapped onto the **Kalapurusha** (*Kāla Puruṣa*, "Time personified / cosmic
being"): head at Mesha, feet at Meena. BPHS gives the canonical limb list for the twelve
signs in order as **"Head, face, arms, heart, stomach, hip, space below navel, privities,
thighs, knees, ankles and feet"**
([BPHS](https://archive.org/stream/brihatparasarahorashastrabyr.santhanam/Brihat%20Par%C4%81%C5%9Bara%20Hor%C4%81%20%C5%9Ah%C4%81stra%20By%20R.%20Santhanam_djvu.txt)).

| # | Sign | Classical Jyotisha limb (BPHS) | Sanskrit term |
|---|------|--------------------------------|----------------|
| 1 | Mesha | Head | śira |
| 2 | Vrushabha | Face / mouth | mukha |
| 3 | Mithuna | Arms / shoulders | bāhu |
| 4 | Kataka | Heart / chest | hṛdaya |
| 5 | Sinha | Stomach / belly | kukṣi / udara |
| 6 | Kanya | Hip / waist | kaṭi |
| 7 | Thula | Space below the navel (pelvis / groin) | vasti (basti) |
| 8 | Vrushchika | Privities (genitals) | guhya |
| 9 | Dhanu | Thighs | ūru |
| 10 | Makara | Knees | jānu |
| 11 | Kumbha | Shanks / calves / ankles | jaṅghā |
| 12 | Meena | Feet | pāda |

**Variant (medical / modern) mapping — flagged.** Many modern medical-astrology
references shift the associations from Virgo onward toward the Western melothesia table
(e.g. Virgo = abdomen/intestines, Libra = kidneys/lower back, Scorpio = reproductive/
excretory organs), rather than the classical hip / below-navel / privities
([AstroShastra — Kalapurusha](https://www.astroshastra.com/articles/kalapurusha.php)):

| Sign | Modern medical-astrology body parts |
|------|-------------------------------------|
| Mesha | Head, brain, face, upper jaw |
| Vrushabha | Throat, neck, vocal cords, lower jaw |
| Mithuna | Shoulders, arms, hands, lungs |
| Kataka | Chest, breasts, heart, ribs |
| Sinha | Stomach, upper back, spine |
| Kanya | Abdomen, intestines, digestive system |
| Thula | Kidneys, lower back, skin |
| Vrushchika | Reproductive organs, bladder, excretory system |
| Dhanu | Hips, thighs, liver |
| Makara | Knees, joints, skeletal system |
| Kumbha | Calves, ankles, circulatory system |
| Meena | Feet, toes, lymphatic system |

For a **Jyotisha/Sinhala** app the **classical BPHS limbs are the primary/authoritative
set**; the modern column is provided for cross-referencing only. The two agree at the
extremes (head→feet) and diverge most in the mid-zodiac.

---

## Consolidated reference table

Everything above in one row per sign (classical limb used).

| # | Sinhala | English | Deg | Lord | Element | Quality | Gender | Kalapurusha |
|---|---------|---------|-----|------|---------|---------|--------|-------------|
| 1 | මේෂ Mesha | Aries | 0–30 | Mars | Fire | Movable | Male | Head |
| 2 | වෘෂභ Vrushabha | Taurus | 30–60 | Venus | Earth | Fixed | Female | Face |
| 3 | මිථුන Mithuna | Gemini | 60–90 | Mercury | Air | Dual | Male | Arms/shoulders |
| 4 | කටක Kataka | Cancer | 90–120 | Moon | Water | Movable | Female | Heart/chest |
| 5 | සිංහ Sinha | Leo | 120–150 | Sun | Fire | Fixed | Male | Stomach/belly |
| 6 | කන්‍යා Kanya | Virgo | 150–180 | Mercury | Earth | Dual | Female | Hip/waist |
| 7 | තුලා Thula | Libra | 180–210 | Venus | Air | Movable | Male | Below navel/pelvis |
| 8 | වෘශ්චික Vrushchika | Scorpio | 210–240 | Mars | Water | Fixed | Female | Genitals |
| 9 | ධනු Dhanu | Sagittarius | 240–270 | Jupiter | Fire | Dual | Male | Thighs |
| 10 | මකර Makara | Capricorn | 270–300 | Saturn | Earth | Movable | Female | Knees |
| 11 | කුම්භ Kumbha | Aquarius | 300–330 | Saturn | Air | Fixed | Male | Shanks/calves |
| 12 | මීන Meena | Pisces | 330–360 | Jupiter | Water | Dual | Female | Feet |

---

## Sri-Lanka-specific practice vs pan-Indian Jyotisha

The **sign definitions themselves are identical** to pan-Indian Vedic astrology — same
Sanskrit-derived names, same sidereal boundaries, same lords/elements/qualities/genders.
Sri Lankan distinctives sit *around* the rasi, not in them:

- **Sidereal + Lahiri ayanamsa** is the Sri Lankan standard, and almanacs publish
  *nirayana* longitudes on the 30°-grid above
  ([AstroValue Sri Lanka](https://www.astrovalue.com/planetary-positions/sri-lanka)).
- **Whole-sign houses** (one sign = one house / *bhava*) are the norm, so *rasi* and
  *lagna* boundaries coincide
  ([Next Travel Sri Lanka](https://nexttravelsrilanka.com/sri-lankan-astrology/)).
- **Moon-sign primacy:** the **Chandra Lagna** (Moon rasi) and birth **nakshatra/nekath**
  are the primary chart anchors, not the Sun sign
  ([Next Travel Sri Lanka](https://nexttravelsrilanka.com/sri-lankan-astrology/)).
- **Local vocabulary:** Sinhala planet names (Iru, Sandu, Kuja/Angaharu, Budha,
  Guru/Brahaspathi, Sikuru, Senasuru) and the *lagnaya / rāśiya* usage; timing practice
  framed as **nekath** (auspicious moments) and **Buddhist karma/samsara** context
  ([Lanka Wisdom](https://lankawisdom.com/astrology.html)).
- Sri Lankan writers sometimes list **Uranus/Neptune/Pluto** as *Indra/Waruna/Yama*
  ([Next Travel Sri Lanka](https://nexttravelsrilanka.com/sri-lankan-astrology/)), but
  these are **not** classical rasi lords and must not be used as sign rulers in the app.

---

## Uncertainties / conflicts flagged

- **Body parts:** classical BPHS Kalapurusha limbs vs the modern medical-astrology table
  diverge from Virgo onward (see the two tables above). App should treat **classical as
  canonical**.
- **Romanization spread:** Sinhala romanization is not standardized — Vrushabha/Wrushabha/
  Wrushamba, Sinha/Simha, Thula/Tula, Kataka/Karkataka all occur across sources. Sinhala
  script forms are the stable anchor. (One dictionary source mis-spelled Virgo as කාන්‍යා;
  the correct form is **කන්‍යා**.)
- **Cancer's name:** astrological කටක/කර්කටක (Kataka/Karkaṭaka) vs the literal-dictionary
  පිළිකාව (*piḷikāva*, "tumour") — only the former is correct for the app.
- **Exact ayanamsa value:** sources round the 2026 Lahiri figure differently (24°07′–08′
  from Jagannatha Hora vs ~24°13′–14′ elsewhere). The rasi *boundaries* are unaffected;
  resolve the precise ayanamsa in the dedicated ayanamsa note.

---

## Sources

- [Brihat Parashara Hora Shastra (R. Santhanam, full text)](https://archive.org/stream/brihatparasarahorashastrabyr.santhanam/Brihat%20Par%C4%81%C5%9Bara%20Hor%C4%81%20%C5%9Ah%C4%81stra%20By%20R.%20Santhanam_djvu.txt) — canonical limbs, modalities, elements, gender
- [Talkpal — traditional Sinhala zodiac terms](https://talkpal.ai/culture/what-are-the-traditional-terms-for-astrological-signs-in-sinhala/) — Sinhala sign names
- [Next Travel Sri Lanka — Sri Lankan astrology](https://nexttravelsrilanka.com/sri-lankan-astrology/) — Sinhala signs, planets, Lahiri/sidereal, practice
- [Lanka Wisdom — Sri Lanka astrology](https://lankawisdom.com/astrology.html) — Sinhala planet names and significations
- [AstroValue — Sri Lanka sidereal/nirayana positions](https://www.astrovalue.com/planetary-positions/sri-lanka) — nirayana longitudes on the 30° grid
- [Learn Entry — zodiac in Sinhala](https://www.learnentry.com/english-sinhala/vocabulary/zodiac-in-sinhala/) — Sinhala script (with literal-mistranslation caveat)
- [AstroShastra — Kalapurusha](https://www.astroshastra.com/articles/kalapurusha.php) — modern medical body-part mapping
- [PocketPandit — movable/fixed/dual signs](https://blog.pocketpandit.com/fixed-signs-movable-and-dual-signs/) — modality classification
- [Jagannatha Hora — Lahiri ayanamsa 2026](https://jagannathhora.com/lahiri-ayanamsa-value/) — ayanamsa value for context

---

## Verification (independent check)

Adversarial fact-check of the app-critical numeric claims, 2026-07-04. Method: independent
web verification against multiple sources, plus recomputation from a fixed epoch anchor.

**CORRECTED — headline Lahiri ayanamsa value for 1 Jan 2026 (line 20).**
The note states **24° 07′ 47″**. This is wrong for 2026 — it is roughly the ~2020 value.
The correct Lahiri (Chitra Paksha) figure for early 2026 is **≈ 24° 13′** (about 5–6′
higher). Verification:
- Fixed anchor: Lahiri ayanamsa at J2000.0 (1 Jan 2000) = **23° 51′ 11″** (= 23.853222°),
  the N.C. Lahiri / Indian-government value, matching Swiss Ephemeris and AstroSage
  (23° 51′ 11–23″).
- Precession rate ≈ **50.29″/yr** (the note's "~50″/yr" is correct).
- 2000 → 2026 = 26 yr × 50.29″ = 1307.5″ = 21′ 47″. So 23° 51′ 11″ + 21′ 47″ =
  **24° 12′ 58″ ≈ 24° 13′**.
- Cross-check from a nearer anchor: 2024 ≈ 24° 11′ (AstroSage/astro-seek); + 2 yr →
  24° 12′ 40″ ≈ 24° 13′. Consistent.
- The cited jagannathhora.com "24° 07′ 47″" appears stale/incorrect for 2026 (that value
  corresponds to ~2020, since (24°07′47″ − 23°51′11″)/50.29″ ≈ 19.8 yr). The note's own
  "Uncertainties" section already flagged the 24°07′–08′ vs ~24°13′–14′ split; the
  ~24° 13′ camp is the correct one, and the 24°07′47″ headline should not be treated as
  the primary value.

  Sources: [AstroSage ayanamsa calculator](https://www.astrosage.com/astrology/ayanamsa-calculator.asp);
  [astro-seek ayanamsa calculator](https://horoscopes.astro-seek.com/ayanamsa-sidereal-calculator);
  [Swiss Ephemeris sidereal (Lahiri) docs](https://www.astro.com/swisseph/swisseph.htm).

  **App impact is limited but real:** the note correctly states the rasi *boundaries*
  (exact 30° multiples in the sidereal frame) are unaffected by the ayanamsa value, and it
  defers the precise ayanamsa to a dedicated note. So the 30°-grid math is safe. But any
  tropical→sidereal conversion that used 24°07′47″ would be ~5–6′ low, enough to
  mis-classify a body sitting within ~6′ of a sign cusp. Fix the headline value (or move
  it entirely to the ayanamsa note) to ≈ 24° 13′.

**CONFIRMED — structural / non-numeric-headline claims (spot-checked, all correct):**
- 12 signs × exactly 30° tiling 360°, half-open boundaries at exact 30° multiples — canonical (BPHS).
- Classical rulerships (Mesha Mars, Vrishabha Venus, Mithuna Mercury, Kataka Moon, Sinha Sun,
  Kanya Mercury, Thula Venus, Vrishchika Mars, Dhanu Jupiter, Makara/Kumbha Saturn, Meena Jupiter),
  no outer-planet lords — correct classical scheme.
- Element trines (fire Mesha/Sinha/Dhanu; earth Vrishabha/Kanya/Makara; air Mithuna/Thula/Kumbha;
  water Kataka/Vrishchika/Meena) — correct.
- Modality (chara 1/4/7/10, sthira 2/5/8/11, dvisvabhava 3/6/9/12) — correct.
- Gender alternation (odd male / even female from Mesha) — correct per BPHS.
- Kalapurusha limb sequence (head at Mesha → feet at Meena, BPHS list) — correct;
  the modern medical-melothesia variant is correctly flagged as secondary.

**CONFIRMED — Chitra/Spica anchoring:** Chitra Paksha Lahiri fixes Spica (Chitra) at ≈ 180°
sidereal (0° sidereal Libra); the note's "near 180°00′" phrasing is accurate (standard
Lahiri sits within a few arcminutes of exactly 180°).

**Overall:** the sign-definition math the app depends on (names, 30° boundaries, lords,
elements, modalities, gender, limbs) is sound. The single defect is the stale ayanamsa
*context* value (24°07′47″ → ≈ 24°13′), which does not affect the fixed boundary grid.
