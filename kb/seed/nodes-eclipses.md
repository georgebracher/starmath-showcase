# Rahu/Ketu nodes & eclipses

**Rāhu** (राहु / රාහු *Rāhu*) and **Ketu** (केतु / කේතු *Kēthu*) are the two **lunar nodes** — the points where the Moon's orbit crosses the ecliptic (the Sun's apparent path). They are the only two of the nine *grahas* (navagraha) that are **not physical bodies**: they are geometric intersection points, which is exactly why classical texts call them *chāyā grahas* ("shadow planets") and tie them to eclipses ([Wikipedia — Rahu](https://en.wikipedia.org/wiki/Rahu), [Komilla — Shadow Planets](https://komilla.com/lib-rahu-ketu-shadow-planets.html)).

For **Star Math Mansplained** the nodes matter twice over: (1) they are two of the points whose sidereal longitude the app plots and whose conjunctions it ranks for rarity, and (2) the geometry of the nodes is the entire physical basis for eclipses (*grahaṇa*), which are the rarest and most culturally charged sky events the app can flag. This note pins down the **node motion rate** and the **exact geometric condition for an eclipse** — the two app-critical deliverables — plus the cultural (Sinhala Buddhist) layer that makes grahana meaningful in Sri Lanka.

> **Sidereal dependency (read first).** Everything below is stated in longitude. The app computes **sidereal** longitude via the **Lahiri (Chitrapaksha) ayanamsa**, so a node's *nakshatra* and *rasi* — and therefore which nakshatra an eclipse "falls in" — depend on the ayanamsa. The node's *rate* of motion is frame-independent (sidereal ≈ tropical rate here, since the ayanamsa drift of ~50″/yr is tiny next to the node's ~19°/yr), but its *position label* is ayanamsa-dependent.

---

## 1. What the nodes are (astronomy)

The Moon's orbital plane is tilted **≈ 5°09′ (5.145°)** to the ecliptic. Two planes that are not parallel intersect in a line; that line pierces the celestial sphere at two opposite points — the **nodes** ([Space.com — eclipse seasons](https://www.space.com/stargazing/eclipses/why-solar-and-lunar-eclipses-come-in-pairs-and-what-an-eclipse-season-really-is), [bitstream — Geometry of Eclipses](https://members.bitstream.net/bunlion/bpi/EclGeom.html)).

| Node | Sanskrit / Sinhala | Astronomical meaning | Sign convention |
|------|--------------------|----------------------|-----------------|
| **Rāhu** (North Node) | राहु / රාහු | **Ascending node** — Moon crosses ecliptic going **south → north** | Head of the dragon |
| **Ketu** (South Node) | केतु / කේතු | **Descending node** — Moon crosses ecliptic going **north → south** | Tail of the dragon |

Because the two nodes are the two ends of one line through Earth's centre, **Rāhu and Ketu are always exactly 180° apart** — a perfect opposition, always **6 rāsi apart**, at the **same degree/minute** of opposite signs ([VedicAstrology.net.au](https://vedicastrology.net.au/blog/vedic-articles/rahu-and-ketu/), [GaneshaSpeaks — Nodes](https://www.ganeshaspeaks.com/astrology/planets/nodes/)). The app can therefore store **one** node longitude and derive the other as `+180°`.

---

## 2. Mean node vs true node

There are two standard ways to compute the node longitude, and Swiss Ephemeris (the reference engine most sidereal apps calibrate against) exposes **both** ([astro.com Swiss Ephemeris](https://www.astro.com/swisseph/swepha_e.htm), [Chakra.lv — true vs mean node](http://www.chakra.lv/blog/2016/05/08/difference-between-true-nodes-and-mean-nodes/)).

| | **Mean node** (*madhyama*) | **True / osculating node** (*sphuṭa*) |
|---|---------------------------|----------------------------------------|
| Definition | Node of the Moon's **average** orbit — a smoothed, secular position | Node of the Moon's **instantaneous** osculating orbit at that moment |
| Motion | **Always retrograde**, perfectly uniform | Retrograde **on average**, but wobbles: goes stationary and briefly **direct (prograde)** repeatedly |
| Direction reversals | Never | Several short direct spells per month (fortnightly wobble) |
| Position vs the other | Differs by **up to ≈ 1.5°** (can be enough to flip the node into the adjacent nakshatra or even rāsi near a boundary) | — |

Key facts:

- **The mean node never turns direct** — its retrograde motion is an artifact of averaging. The **true node** genuinely oscillates around the mean and turns direct for short intervals, because the real orbit is perturbed by the Sun ([Chakra.lv](http://www.chakra.lv/blog/2016/05/08/difference-between-true-nodes-and-mean-nodes/), [Anahita Rao — Mean vs True](https://www.anahitarao.com/rahu-ketu-using-mean-node-vs-true-node/), [Kerykeion — Mean vs True](https://kerykeion.net/content/learn-astrology/foundation-mean-true-node)).
- **The mean and true node are never more than ≈ 1.5° apart** ([Anahita Rao](https://www.anahitarao.com/rahu-ketu-using-mean-node-vs-true-node/)). That 1.5° can straddle a nakshatra boundary (a nakshatra is 13°20′) or, rarely, a rāsi boundary — so the choice of mean vs true can change the **nakshatra label** of the node, which cascades into a Rahu/Ketu-started Vimshottari dasha.
- **Most Vedic/Jyotisha practice — including classical Sri Lankan almanac (*litha*) practice — uses the MEAN node.** The classical texts assume uniform retrograde motion, and mean node reproduces that. True node is favoured by a minority who want the astronomically instantaneous crossing point ([Anahita Rao](https://www.anahitarao.com/rahu-ketu-using-mean-node-vs-true-node/), [BP Lama — Mean/True](https://barbarapijan.com/bpa/Graha/Rahu/Rahu_Ketu_Mean_True.htm)).

> **App decision (flag).** Pick **mean node** as the default to match Sinhala/Jyotisha convention and to guarantee monotonic retrograde motion (simpler rarity math, no direction flips). Offer true node as an option. Whichever is chosen, **use it consistently** for both node plotting and any eclipse test. Document it — near a nakshatra boundary the two disagree.

---

## 3. The ~18.6-year nodal regression cycle & motion rate

The nodes **regress** (drift **westward / retrograde**) around the ecliptic, driven by the Sun's gravitational torque on the tilted lunar orbit. Viewed from celestial north they move **clockwise**, opposite to the Moon's own orbital direction ([Wikipedia — Lunar node](https://en.wikipedia.org/wiki/Lunar_node), [Wikipedia — Lunar precession](https://en.wikipedia.org/wiki/Lunar_precession)).

### The cycle

- **One full revolution = 18.612958 years = 6,798.383 days** (measured against the ecliptic; this is the *draconic period* / *nodal period*). Commonly rounded to **18.6 years** ([Wikipedia — Lunar node](https://en.wikipedia.org/wiki/Lunar_node)).
- Against a fixed inertial frame (ICRS) it is 18.599525 years — the ~0.013-year difference is Earth's ecliptic precession; **use the 18.612958-yr ecliptic figure for a sidereal astrology app** ([Wikipedia — Lunar node](https://en.wikipedia.org/wiki/Lunar_node)).

### Mean node motion rate (app constants)

Derived from the period `360° ÷ 6,798.383 days`:

| Interval | Node moves (retrograde) | Notes |
|----------|--------------------------|-------|
| **Per day** | **0.0529539° ≈ 3.177′** | `360 / 6798.383` ([Grokipedia — Nodal precession](https://grokipedia.com/page/Nodal_precession)) |
| Per (Julian) year | **≈ 19.34°** (Wikipedia rounds to **19.35°**) | `0.0529539 × 365.25` ([Wikipedia — Lunar node](https://en.wikipedia.org/wiki/Lunar_node)) |
| Per month (~30 d) | ≈ 1.59° | ~1.6°/month backward ([VedicAstrology.net.au](https://vedicastrology.net.au/blog/vedic-articles/rahu-and-ketu/)) |
| Per **nakshatra** (13°20′) | **≈ 8.3 months** | `13.333° / 19.34°/yr = 0.689 yr` |
| Per **rāsi** (30°) | **≈ 18.6 months (1.55 yr)** | `30° / 19.34°/yr` |
| Full circuit | **18.6 years** | 6,798.383 days |

Some Jyotisha sources quote the rate as **19°20′ per year** ([GaneshaSpeaks](https://www.ganeshaspeaks.com/astrology/planets/nodes/), search-confirmed value 19°20′); 19°20′ = 19.33°, consistent with 19.34–19.35°. The small spread is rounding, not disagreement.

> **App note.** For the *mean* node, longitude is essentially linear: `λ_Rahu(t) = λ_0 − 0.0529539°·(t − t0 in days)` (mod 360), with Ketu = Rahu + 180°. This makes node conjunction timing analytic. For the *true* node, use the ephemeris directly (it is non-monotonic).

---

## 4. Rahu/Ketu geometry summary (for rarity math)

| Property | Value | Source |
|----------|-------|--------|
| Separation Rahu↔Ketu | **exactly 180°** (always) | [VedicAstrology.net.au](https://vedicastrology.net.au/blog/vedic-articles/rahu-and-ketu/) |
| Motion | **retrograde**, mean node uniformly so | [Wikipedia — Lunar node](https://en.wikipedia.org/wiki/Lunar_node) |
| Mean rate | 0.0529539°/day ≈ 19.34°/yr | [Grokipedia](https://grokipedia.com/page/Nodal_precession) |
| Orbital inclination (defines node) | 5°09′ (5.145°) | [Space.com](https://www.space.com/stargazing/eclipses/why-solar-and-lunar-eclipses-come-in-pairs-and-what-an-eclipse-season-really-is) |
| Nakshatras ruled by Rāhu | Ārdrā, Svāti, Śatabhiṣā | [Komilla](https://komilla.com/lib-rahu-ketu-shadow-planets.html) |
| Nakshatras ruled by Ketu | Aśvinī, Maghā, Mūla | [Komilla](https://komilla.com/lib-rahu-ketu-shadow-planets.html) |

Consequence for conjunction-rarity: a body conjunct Rāhu is, by construction, **exactly opposite** (in opposition to) Ketu, and vice-versa. Any "conjunct a node" event is simultaneously a node-alignment event on the opposite axis. Because the node moves so slowly (~1.6°/month) relative to the Moon (~13°/day) and Sun (~1°/day), **node conjunctions with fast bodies are common; node conjunctions with slow bodies (Saturn, Jupiter) are rare and long-lasting.**

---

## 5. How eclipses occur — the geometric condition (APP-CRITICAL)

An eclipse needs **two conditions at the same instant** ([Space.com](https://www.space.com/stargazing/eclipses/why-solar-and-lunar-eclipses-come-in-pairs-and-what-an-eclipse-season-really-is), [Britannica — Eclipse prediction](https://www.britannica.com/science/eclipse/Prediction-and-calculation-of-solar-and-lunar-eclipses)):

1. **Syzygy** — Sun, Earth, Moon in a line:
   - **New Moon** (Sun–Moon conjunction, 0° elongation) → possible **solar** eclipse (*sūrya grahaṇa*).
   - **Full Moon** (Sun–Moon opposition, 180°) → possible **lunar** eclipse (*chandra grahaṇa*).
2. **Node proximity** — the syzygy must happen while the Moon (and Sun) is **near a node**, i.e. within the *ecliptic limit* of Rāhu or Ketu. Away from a node the Moon passes up to ~5° above or below the Sun/shadow and there is **no** eclipse ([bitstream](https://members.bitstream.net/bunlion/bpi/EclGeom.html)).

So: **every eclipse is a syzygy occurring near a node** — which is precisely why Jyotisha assigns eclipses to Rāhu/Ketu.

### Ecliptic limits (the numeric test)

The **ecliptic limit** is the maximum angular distance (along the ecliptic) of the syzygy from the node for an eclipse to occur. Because the Sun–Earth–Moon distances and shadow sizes vary, each limit is a **band**: within the *minor (inner) limit* an eclipse is **certain**; beyond the *major (outer) limit* it is **impossible**; between them it is **possible** (depends on the exact configuration) ([bitstream](https://members.bitstream.net/bunlion/bpi/EclGeom.html), [EclipseWise — Lunar statistics](https://www.eclipsewise.com/lunar/LEhelp/LEstatistics.html)).

| Eclipse type | Certain within (minor) | Possible out to (major) | Impossible beyond |
|--------------|------------------------|--------------------------|-------------------|
| **Solar — partial** (any solar eclipse) | ~15.4° | **≈ 18.4° (max ~18°31′)** | > 18.5° |
| **Solar — central** (total/annular) | ~9.9° | **≈ 11.8° (max ~11°50′)** | > 11.9° |
| **Lunar — umbral partial** (any umbral) | ~9.5° | **≈ 12.2° (max ~12°15′)** | > 12.3° |
| **Lunar — total umbral** | ~3.8° | **≈ 5.9° (max ~6°)** | > 6° |
| **Lunar — penumbral** | ~13° | **≈ 16.5°** | > ~16.7° |

Values from [bitstream — Geometry of Eclipses](https://members.bitstream.net/bunlion/bpi/EclGeom.html) ("18° partial / 10–12° total, no eclipse beyond 18°"), [EclipseWise — Lunar statistics](https://www.eclipsewise.com/lunar/LEhelp/LEstatistics.html) and the Meeus limits confirmed via search (partial solar 18°.4, central solar 11°.8, partial lunar 12°.2, total lunar 5°.9). Wikipedia's rule-of-thumb: *"If a New Moon takes place within about 17° of a node, then a solar eclipse will be visible from some location on Earth"* ([Wikipedia — Eclipse cycle](https://en.wikipedia.org/wiki/Eclipse_cycle)).

> **App implementation (eclipse-possible flag).** At any computed syzygy, let `d = |ecliptic-longitude of the syzygy point − longitude of the nearest node|` (i.e. how far Sun/Moon is from Rāhu or Ketu; equivalently drive it from the Moon's ecliptic latitude at syzygy). Then:
> - **Solar (New Moon):** eclipse possible if `d ≤ 18.5°`; certain if `d ≤ 15.4°`; central if `d ≤ 11.8°`.
> - **Lunar (Full Moon):** umbral possible if `d ≤ 12.3°`; total if `d ≤ 6°`; penumbral if `d ≤ ~16.7°`.
>
> These bands are the physical justification for treating a **luminary–node conjunction at syzygy** as an eclipse. They are approximate (±) because real limits vary with Earth–Moon–Sun distance; for exact eclipse prediction defer to Swiss Ephemeris `swe_sol_eclipse_*` / `swe_lun_eclipse_*`. Use the limits above for **rarity/eligibility flagging**, not for contact-time prediction.

---

## 6. Eclipse seasons, the eclipse year & the Saros

### Eclipse seasons

The Sun crosses each node once per trip round the ecliptic. As it approaches a node it enters a ~34° "eclipse zone" (±~17°), taking about **34.5 days** to cross it at ~0.99°/day — this window is an **eclipse season**. Every eclipse season yields **at least one, sometimes two** solar eclipses (and usually a lunar eclipse a fortnight before/after) ([Wikipedia — Eclipse cycle](https://en.wikipedia.org/wiki/Eclipse_cycle), [Space.com](https://www.space.com/stargazing/eclipses/why-solar-and-lunar-eclipses-come-in-pairs-and-what-an-eclipse-season-really-is)). This is **why eclipses come in pairs/triples** ~2 weeks apart.

### The eclipse (draconic) year and why seasons drift

Because the nodes **regress**, the Sun returns to the same node **sooner** than it returns to the same star. That period is the **eclipse year / draconic year = 346.620076 days (~346.62 d)** — about **18.6 days shorter than a 365.25-day calendar year** ([Wikipedia — Eclipse cycle](https://en.wikipedia.org/wiki/Eclipse_cycle)). So:

- Eclipse seasons recur every **half eclipse year ≈ 173.31 days** ([Wikipedia — Saros](https://en.wikipedia.org/wiki/Saros_(astronomy)), [Wikipedia — Eclipse cycle](https://en.wikipedia.org/wiki/Eclipse_cycle)).
- Eclipse seasons **slide ~18–19 days earlier each calendar year** — the visible signature of the 18.6-yr nodal regression.

### Key lunar periods (app reference constants)

| Period | Length (days) | Meaning |
|--------|---------------|---------|
| **Synodic month** | **29.530589** | New Moon → New Moon (drives syzygy) |
| **Draconic month** | **27.212221** | Node → same node (drives eclipse geometry) |
| **Anomalistic month** | **27.554550** | Perigee → perigee (drives shadow size, total vs annular) |
| **Eclipse (draconic) year** | **346.620076** | Sun → same node |
| **Half eclipse year** | **173.31** | Interval between eclipse seasons |

Sources: [Wikipedia — Eclipse cycle](https://en.wikipedia.org/wiki/Eclipse_cycle), [Wikipedia — Saros](https://en.wikipedia.org/wiki/Saros_(astronomy)).

### Eclipses per year

Minimum **2** eclipses per calendar year (both solar); maximum **7** (in a year with two eclipse seasons plus a third partial season straddling the year ends) ([Space.com](https://www.space.com/stargazing/eclipses/why-solar-and-lunar-eclipses-come-in-pairs-and-what-an-eclipse-season-really-is), [Vedantu — eclipse frequency](https://www.vedantu.com/physics/frequency-of-solar-and-lunar-eclipses)).

### The Saros cycle

The **Saros** is the great eclipse-repetition period: an eclipse recurs with nearly identical geometry one saros later because three lunar periods nearly commensurate ([Wikipedia — Saros](https://en.wikipedia.org/wiki/Saros_(astronomy)), [NASA — Eclipses and the Saros](https://eclipse.gsfc.nasa.gov/SEsaros/SEsaros.html)):

| Quantity | Value |
|----------|-------|
| **Saros length** | **6,585.3211 days = 18 years 11 days 8 hours** (≈ 18.03 Julian yr) |
| = synodic months | **223** (exact-ish) |
| = draconic months | **241.999 (≈ 242)** — returns Moon to the node |
| = anomalistic months | **238.992 (≈ 239)** — returns similar shadow size |
| = eclipse years | **18.999 (≈ 19)** = 38 eclipse seasons |
| Extra **⅓ day** | each next eclipse ~8 h later → visibility shifts **~120° west** |
| **Exeligmos** (triple saros) | 3 × saros = **19,755.96 days** → restores same longitude/time-of-day |
| **Inex** | 29 years − ~20 days (links a saros to the next series) |

A **saros series** begins with a small partial eclipse when the syzygy is ~15–18° from the node, and over ~12–13 centuries the eclipse point creeps across the node (through central eclipses) and out the other side until eclipses stop ([Wikipedia — Saros](https://en.wikipedia.org/wiki/Saros_(astronomy)), [NASA — Saros](https://eclipse.gsfc.nasa.gov/SEsaros/SEsaros.html)).

---

## 7. How eclipses map onto nakshatra & rāsi

An eclipse happens **at a node**, so the eclipse's ecliptic longitude ≈ the current longitude of **Rāhu or Ketu**. Therefore:

- The eclipse "falls in" whatever **nakshatra and rāsi Rāhu/Ketu occupies** at that time (in the app's **Lahiri sidereal** frame). A **solar** eclipse's longitude = the Sun's = the node's; a **lunar** eclipse's longitude = the Moon's ≈ the *opposite* node.
- Because the nodes regress ~19.34°/yr, the **eclipse point drifts ~19° westward through the zodiac each year**, moving roughly **one nakshatra every ~8.3 months** and **one rāsi every ~18.6 months** (§3). Over a full 18.6-yr cycle the eclipse axis sweeps all 27 nakshatras / 12 rāsi.
- Within a **saros series**, successive eclipses (18 yr 11 d apart) land ~0.5° further along and shifted ~120° west in geography, so a series slowly migrates through adjacent nakshatras over centuries.

**Jyotisha reading.** The nakshatra/rāsi of the grahana, and any natal planet or the janma nakshatra/rāsi it lands on, is what makes an eclipse personally significant. An eclipse (or natal Sun/Moon closely conjunct a node) on one's birth star is read as **grahaṇa doṣa** — "eclipse affliction" — in Vedic and Sri Lankan practice ([Sri Siva Kameswari — Grahana Dosha, via search](https://sivakameswari.org/grahana-eclipse/)). **App tie-in:** flag when an eclipse longitude falls in the user's *janma nakshatra* or conjuncts a natal luminary within the ecliptic-limit band.

---

## 8. Sri Lankan cultural view of grahana (Sinhala Buddhist)

This is where Sri Lankan practice **diverges from pan-Indian (Hindu) Jyotisha** while sharing the same astronomy.

### Shared myth (pan-Indian layer)

The classical cause is the **Samudra Manthana** (churning of the ocean): the asura **Svarbhānu** sneaks a sip of *amṛta* (immortality nectar); the Sun and Moon expose him; Viṣṇu as Mohinī beheads him with the Sudarśana Chakra — but he is already immortal, so his **head becomes Rāhu** and his **body/tail becomes Ketu**. In revenge Rāhu forever chases and **swallows** the Sun and Moon, causing eclipses; lacking a body, the luminary re-emerges through his neck ([Wikipedia — Grahana](https://en.wikipedia.org/wiki/Grahana), [Wikipedia — Rahu](https://en.wikipedia.org/wiki/Rahu), [Mythlok — Rahu](https://mythlok.com/rahu/)). Terms:

| Sinhala | Transliteration | Meaning |
|---------|-----------------|---------|
| ග්‍රහණය | *grahaṇaya* | eclipse (lit. "a seizing") |
| සූර්ය ග්‍රහණය / ඉර ග්‍රහණය | *sūrya / ira grahaṇaya* | solar eclipse |
| චන්ද්‍ර ග්‍රහණය / සඳ ග්‍රහණය | *chandra / saňda grahaṇaya* | lunar eclipse |
| රාහු | *Rāhu* | the seizing node/demon |
| නැකත | *nekatha* | nakshatra (birth star) |
| ලිත | *litha* | traditional almanac |

### The distinctly Sri Lankan / Theravada Buddhist framing

Unlike Hindu India, Sri Lankan Buddhists read the eclipse through a **canonical Pāli story**, not the Purāṇic one. In the **Candima Sutta** (SN 2.9) and **Suriya Sutta** (SN 2.10) of the Saṃyutta Nikāya, the moon-deva **Candimā** and sun-deva **Suriya** are each **seized by Rāhu, lord of the asuras**; they recite a verse taking refuge in the Buddha; the Buddha commands *"O Rāhu, Candimā has gone for refuge to the Tathāgata… release Candimā,"* and Rāhu, trembling, lets go and flees ([Access to Insight — Candima Sutta SN 2.9](https://www.accesstoinsight.org/tipitaka/sn/sn02/sn02.009.piya.html), [Access to Insight — Suriya Sutta SN 2.10](https://www.accesstoinsight.org/tipitaka/sn/sn02/sn02.010.piya.html)).

- These two suttas are recited as **paritta (Sinhala *pirith*, පිරිත්)** — protective chanting — specifically as a **remedy against Rāhu's affliction**, and pirith generally is held to ward off *"evil influences of the planets"* ([Access to Insight — Candima Sutta](https://www.accesstoinsight.org/tipitaka/sn/sn02/sn02.009.piya.html), [Kariyawasam — Buddhist Ceremonies & Rituals of Sri Lanka](https://www.accesstoinsight.org/lib/authors/kariyawasam/wheel402.html)). **This Buddhist-canonical, refuge-in-the-Buddha framing is the key Sri-Lanka-specific difference** from Hindu grahana observance.
- Sri Lankan **Buddhism coexists with a strong astrological substrate** (*nekath*): almanacs, birth-chart reading and planetary-remedy ritual (*bali*, *tovil*) run alongside temple Buddhism ([Facts and Details — Sri Lanka superstitions/astrologers](https://factsanddetails.com/south-asia/Srilanka/Ethnic_Groups_and_Minorities_Srilanka/entry-7976.html), [Kemper 1980, *American Ethnologist*](https://onlinelibrary.wiley.com/doi/pdf/10.1525/ae.1980.7.4.02a00090)).

### Observances during grahana

Common South-Asian eclipse customs, widely observed in Sri Lanka's Hindu (Tamil) community and partly among Sinhalese: **fasting** (no food/water during the eclipse; food cooked only after it ends), a **sūtaka** avoidance period before/after, **purification baths**, prayers to ancestors, **mantra/pirith chanting**, and **special caution for pregnant women** (told to stay in, avoid sharp implements) — pregnant women, elderly and children being treated as "soft/vulnerable" ([Wikipedia — Grahana](https://en.wikipedia.org/wiki/Grahana), search-confirmed via [Facts and Details](https://factsanddetails.com/south-asia/Srilanka/Ethnic_Groups_and_Minorities_Srilanka/entry-7976.html)). Intensity of these practices in Sri Lanka is **stronger in the Hindu/Tamil community than among Sinhala Buddhists**, for whom the dominant response is pirith/refuge rather than ritual purity (flag — see uncertainties).

### Rāhu kālaya (රාහු කාලය) — a distinct daily practice, not an eclipse

Prominent in Sri Lankan (and South Indian) almanacs but **often confused with eclipses**: **Rāhu kālaya** is a ~**90-minute inauspicious window each day**, ruled by Rāhu, computed from local **sunrise** (so it shifts by city and day), during which one avoids starting anything auspicious ([Rahu-Kalaya.lk](https://rahu-kalaya.lk/), [Compassion Project — Litha with Rahu Kalaya](https://compassionproject.net/litha.php?city=Colombo)). It shares Rāhu's name and inauspicious flavour but is **unrelated to the physical node position or to eclipses** — it is a fixed daily-time-band scheme. The app should keep these separate: *grahaṇa* = real astronomical eclipse; *Rāhu kālaya* = daily electional taboo window.

---

## 9. App implementation summary

**Node plotting**
- Store one node longitude (mean node default), Ketu = Rāhu + 180°.
- Mean node: retrograde, uniform `−0.0529539°/day` (≈ −19.34°/yr); full cycle 6,798.383 d.
- Offer true node (ephemeris-driven, non-monotonic, can go direct, ≤1.5° from mean) as an option; label which is in use.
- Apply **Lahiri** ayanamsa to get sidereal nakshatra/rāsi of the node.

**Eclipse-eligibility flag (rarity/annotation, not contact prediction)**
1. Detect syzygy: New Moon (solar) or Full Moon (lunar).
2. Compute `d` = angular distance of the syzygy from the nearest node.
3. Apply the §5 bands: solar possible ≤18.5° (central ≤11.8°); lunar umbral ≤12.3° (total ≤6°), penumbral ≤~16.7°.
4. Tag the eclipse's **nakshatra/rāsi** (= node's sidereal position); flag **grahaṇa doṣa** if it hits the user's janma nakshatra or a natal luminary.
5. For precise magnitude/contact times, call Swiss Ephemeris eclipse functions rather than the bands.

**Constants block**
```
NODE_PERIOD_DAYS        = 6798.383        # draconic/nodal period (ecliptic frame)
NODE_PERIOD_YEARS       = 18.612958
NODE_RATE_DEG_PER_DAY   = 0.0529539       # mean node, retrograde (negative)
NODE_RATE_DEG_PER_YEAR  = 19.34           # ≈19.35 (Wikipedia); some Jyotisha texts 19°20′
MOON_INCLINATION_DEG    = 5.145           # 5°09′
SYNODIC_MONTH_DAYS      = 29.530589
DRACONIC_MONTH_DAYS     = 27.212221
ANOMALISTIC_MONTH_DAYS  = 27.554550
ECLIPSE_YEAR_DAYS       = 346.620076
ECLIPSE_SEASON_HALF     = 173.31
SAROS_DAYS              = 6585.3211        # 223 synodic ≈ 242 draconic ≈ 239 anomalistic
# Ecliptic limits (deg from node, approximate bands)
SOLAR_LIMIT_PARTIAL_MAX = 18.4
SOLAR_LIMIT_CENTRAL_MAX = 11.8
LUNAR_LIMIT_UMBRAL_MAX  = 12.2
LUNAR_LIMIT_TOTAL_MAX   = 5.9
LUNAR_LIMIT_PENUMBRAL   = 16.5
```

---

## 10. Uncertainties & flags

- **Mean vs true node is a genuine convention fork.** They differ up to ~1.5°, enough to change the node's nakshatra (and any Rahu/Ketu-started dasha) near a boundary. Sinhala/Jyotisha tradition = **mean node**; astronomers/some Western siderealists = true node. **Pick one, document it.** ([Anahita Rao](https://www.anahitarao.com/rahu-ketu-using-mean-node-vs-true-node/))
- **Ecliptic-limit values are bands, not constants.** They vary with Earth–Moon–Sun distances; sources quote slightly different maxima (solar partial 18°–18.6°; total lunar ~5.9°–6°). The table in §5 uses the widely-cited Meeus/EclipseWise maxima. For definitive eclipse yes/no, use Swiss Ephemeris, not the bands. (EclipseWise page returned 403 to automated fetch; values cross-checked via [bitstream](https://members.bitstream.net/bunlion/bpi/EclGeom.html) and search of [EclipseWise — Lunar statistics](https://www.eclipsewise.com/lunar/LEhelp/LEstatistics.html).)
- **Node rate figure spread (19°20′ vs 19.34° vs 19.35°/yr)** is rounding of one physical value (360°/6798.383 d), not a real disagreement.
- **Saros "18 years"** is 18 *calendar* years (with the usual leap days) + 11 d 8 h = 6,585.32 d ≈ 18.03 Julian years; both statements are correct, just different year definitions ([Wikipedia — Saros](https://en.wikipedia.org/wiki/Saros_(astronomy))).
- **Depth of Sinhala Buddhist eclipse *ritual* is thinly documented in English.** The Candima/Suriya Sutta pirith link is well-attested and clearly Sri-Lanka/Theravada-specific; the fasting/purity/pregnancy customs are strongly documented for Hindu grahana and for Sri Lanka's Tamil-Hindu community, but their uptake among Sinhala **Buddhists** specifically is less clearly sourced — treated here as a cultural overlay, flagged as needing a local ethnographic source to pin precisely.
- **Rāhu kālaya ≠ eclipse.** Keep the daily electional Rāhu window separate from astronomical grahana in the app's data model and UI, or users will conflate them.

---

## Verification (independent check)

Adversarial re-verification of the app-critical numeric claims (2026-07-04). Every figure below was independently confirmed against authoritative sources; **no corrections were required**.

**Node motion / periods — CONFIRMED**
- Draconic/nodal period **18.612958 yr = 6,798.383 days**, and ICRS-frame period **18.599525 yr**, both verbatim on [Wikipedia — Lunar node](https://en.wikipedia.org/wiki/Lunar_node). The 0.0134-yr gap is the ecliptic-precession term as the note states.
- Per-year rate: Wikipedia states **"18.6 years or 19.35° per year"**, matching the note's characterisation. The note's own computed **19.34°/yr** (= 360/18.612958 = 19.341) is the more precise value; Wikipedia's 19.35 derives from the rounded 18.6-yr period. The 19°20′ / 19.34 / 19.35 spread is rounding of one physical value, exactly as §3/§10 say. Daily rate 0.0529539°/day = 360/6798.383 checks out.

**Lunar periods — CONFIRMED** (EclipseWise / NASA eclipse periodicity pages)
- Synodic 29.530589 d, draconic 27.212221 d, anomalistic 27.554550 d, eclipse (draconic) year ≈346.6201 d, half-eclipse-year 173.31 d all verified. Eclipse year confirmed as "the Sun's return to the same node," ~18.6 d shorter than the 365.25-d year.

**Saros / exeligmos — CONFIRMED** ([Wikipedia — Saros](https://en.wikipedia.org/wiki/Saros_(astronomy)))
- Saros **6,585.3211 d = 18 yr 11 d 8 h**; **223 synodic ≈ 242 draconic ≈ 239 anomalistic** months; the ⅓-day residue → ~120° westward shift. Exeligmos (triple saros) **19,755.96 d** verified (full precise value 19,755.964 d ≈ 54 yr + ~32 d).

**Ecliptic limits (Meeus) — CONFIRMED**
- Maxima **solar partial 18°.4, central solar 11°.8, partial lunar 12°.2, total lunar 5°.9** confirmed via EclipseWise/Meeus sources. Matches §5 table and the constants block. (These are physical bands, not hard constants, exactly as the note flags.)

**Rulerships & sequence — CONFIRMED**
- Vimshottari nakshatra lords: **Rāhu → Ārdrā, Svāti, Śatabhiṣā; Ketu → Aśvinī, Maghā, Mūla** confirmed across multiple Jyotisha references. Nodes exactly 180° / 6 rāsi apart is geometric and trivially correct. Moon inclination 5.145° (≈5°09′) consistent with the mean lunar orbital inclination.

**Cultural / textual — CONFIRMED**
- **Candima Sutta = SN 2.9** (moon-deva Candimā) and **Suriya Sutta = SN 2.10** (sun-deva Suriya), both seized by Rāhu and released on taking refuge in the Buddha, confirmed (Access to Insight / Saṃyutta Nikāya numbering). Their use as paritta/pirith is well-attested. The Samudra-manthana / Svarbhānu myth and the Rāhu-kālaya-as-daily-window (distinct from eclipse) framing are correctly represented.

**Net verdict:** the numeric backbone of this note is sound and directly usable as app constants. The only residual soft spots are the ones the note already flags itself — mean-vs-true-node convention fork (~1.5°), the ecliptic limits being variable bands rather than fixed thresholds, and the thin English-language sourcing for Sinhala-Buddhist (as opposed to Tamil-Hindu) grahana *ritual* uptake. None of these are factual errors.
