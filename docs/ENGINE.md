# The data engine

`engine/` is a small Python program on the Swiss Ephemeris (`pyswisseph`) that computes
every astronomical number the app ships. It runs offline at build time; the app never calls
an ephemeris for the dial.

## Settings

- **Zodiac:** sidereal, Lahiri ayanamsa (`SIDM_LAHIRI`). Other systems are produced on the
  client by shifting from Lahiri using the ayanamsa table.
- **Ephemeris:** Moshier (`FLG_MOSEPH`), which needs no data files. The one exception is
  Chiron, which Moshier does not model; it uses `seas_18.se1`, downloaded by
  `engine/fetch_ephe.py` from the official Swiss Ephemeris repository at a pinned commit
  and verified by SHA-1.
- **Nodes:** mean node for Rahu; Ketu is Rahu plus 180 degrees.

## Outputs

| Script | Writes | Shape |
|---|---|---|
| `export_web_data.py` | `web/data/sky.js` (generated, 5.6 MB) | `window.SKY = {jd0, jd1, ayanamsa_2026, source, bodies: [{key, en, si, step, lons, lats}], gen}` |
| `tools/slice-sky-core.mjs` | `web/data/sky-core.js` (about 280 KB) | Same shape, a ten-year window from two years before the run date, plus `core: true` |
| `export_tables.py` | `ayanamsa.js`, `apogee.js`, `chiron.js` | Yearly true ayanamsa 1900 to 2101; mean apogee (Lilith) and Chiron every 10 days |
| `export_rarity.py` | `rarity.js` | Per planet pair: event count, frequency per year, return periods per tightness threshold, and events near now |
| (hand-curated) | `nakshatras.js` | 27 nakshatras: deity, ruler, gana, yoni, symbol, shakti, star and nature |

`natal.py`, `snapshot.py` and `validate.py` are command-line checks that export nothing.

## Speed-scaled sampling

Each body gets its own sampling step, chosen so linear interpolation between samples stays
under about 0.1 degree: half a day for the Moon, one to one and a half days for the inner
planets (so retrograde stations stay sharp), up to 24 days for Pluto. The exporter prints
the worst interpolation error per body. This keeps a 200-year window at 5.6 MB.

## Dataset generation id

`gen` is the first 12 hex characters of the SHA-1 of the exported JSON (without `gen`).
`sky-core.js` copies it from the full grid. At runtime the app refuses to swap in a full
grid whose `gen` differs from the core it booted on, so a stale cached file from an older
deploy can never mix with fresh data. Regeneration is deterministic: the same inputs give
a byte-identical `sky.js`.

## Rarity: true sky separation

`export_rarity.py` sweeps 1 CE to 3000 CE daily for every pair of bodies (the Moon is
handled live in JavaScript because it laps everything monthly; Rahu and Ketu are locked
at 180 degrees). For each longitude conjunction it refines the **true angular separation**
using latitude as well as longitude, then buckets events by tightness (3, 2, 1, 0.5, 0.25
and 0.1 degrees) to give return periods. Two planets at the same longitude but far apart
in latitude are not a tight conjunction, and the odds reflect that.

## Validation

`engine/validate.py` (run as `npm run probes` and in CI) checks, against Swiss Ephemeris:

- the Lahiri ayanamsa is in its expected range, and the shipped `ayanamsa.js` agrees;
- known sky events land where they should (a Sun ingress into Mesha in April, the closest
  pass of a Mars and Saturn conjunction);
- the client's own sunrise and sunset code (`web/nekath.js`, run in Node) matches
  `swe.rise_trans` within 2 minutes for Colombo, London, Singapore and Perth across both
  solstices, an equinox and a daylight-saving boundary, and returns no rise or set on a
  polar midnight-sun day instead of NaN.

The function tests separately prove that `sky-core.js` is an exact slice of `sky.js` for
every body. Any failure fails CI.

## Regenerating

```
python3 -m pip install -r engine/requirements.txt
npm run data                      # fetch ephemeris file, export sky.js
node tools/slice-sky-core.mjs     # only when sky.js content changed
python3 engine/export_tables.py   # only when the table inputs change
python3 engine/export_rarity.py   # slow: a 3,000-year sweep
```

Set `SKY_Y0` and `SKY_Y1` to change the window. After any change to a file in `web/`, bump
`RT` in `web/sw.js` and run `node tools/update-sw-lock.mjs`.
