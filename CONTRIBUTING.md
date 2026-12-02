# Contributing

## Local workflow

```
npm ci
python3 -m pip install -r engine/requirements.txt
npm run data          # fetch the pinned ephemeris file, build web/data/sky.js
npm test              # 112 function checks + 125 headless-Chrome checks
npm run probes        # engine/validate.py: shipped tables vs Swiss Ephemeris
```

CI runs the same three steps on every push and pull request
(`.github/workflows/ci.yml`).

## Rules that keep it correct

These are enforced by tests where a test can see them. Break one and the suite fails.

- **Birth data stays on the device.** Charts live in localStorage. Never store them
  server-side. The only paths that move a chart are user actions disclosed in
  `web/privacy.html`: a question that names a saved person (sent once, not stored), a share
  link, and a backup file.
- **Rarity uses true sky separation.** Conjunction verdicts use angular distance on the
  sky (longitude and latitude), never longitude alone.
- **One frame per chart.** Signs, nakshatras, navamsa, dasha, dignities and porondam all
  follow the user's selected zodiac system. The one exception is the almanac (nekath,
  panchanga, daily litha), which is always sidereal Lahiri because it describes the day,
  not the person.
- **Release discipline for web assets.** After changing anything in `web/`, bump `RT` in
  `web/sw.js` and run `node tools/update-sw-lock.mjs`. The lock records a hash of every
  shipped asset; a forgotten bump fails the function tests, so installed phones never get
  stuck on stale code.
- **Data regeneration.** After any engine change that re-exports `web/data/sky.js`, run
  `node tools/slice-sky-core.mjs` to rebuild the boot slice. The slicer verifies the core
  against the full grid and refuses misaligned steps.
- **No em dashes in user-facing copy.** A browser test scans everything the app renders.
- **Secrets never go in files.** API keys and report tokens are Cloudflare secrets set by
  `npm run setup`.

## Code style

- Vanilla JavaScript in IIFEs, `"use strict"`, no framework, no bundler. Each file in
  `web/` is a script tag.
- Comments explain why, and record the decision or bug that produced a rule, so the next
  change doesn't undo it.
- New astronomy maths belongs in `web/astro-core.js`; interpretation text in
  `web/astro-lore.js`.

## Pull requests

Keep each change small and focused, include the tests that prove it, and say in the
description which rule above it touches, if any.
