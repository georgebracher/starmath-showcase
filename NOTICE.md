# Third-party software and data

Star Math is copyright (c) 2026 George Bracher. It uses the following third-party work,
each under its own licence.

| Component | Where | Licence | Notes |
|---|---|---|---|
| Astronomy Engine, Don Cross | `web/lib/astronomy.min.js` (bundled), `astronomy-engine` npm dependency | MIT | The full MIT notice is kept at the top of the bundled file. |
| Swiss Ephemeris, Astrodienst AG, via pyswisseph | `engine/` (Python dependency, not bundled) | AGPL-3.0 or Swiss Ephemeris Professional Licence | Used at build time only to generate `web/data/`. Not redistributed here. |
| `seas_18.se1` asteroid ephemeris, Astrodienst AG | `engine/ephe/` (downloaded by `engine/fetch_ephe.py`, not committed) | As Swiss Ephemeris | Fetched from the official repository at a pinned commit, verified by SHA-1. |
| Wrangler, Cloudflare | dev dependency | MIT or Apache-2.0 | Deploy tooling only. |
| Puppeteer Core, Google | dev dependency | Apache-2.0 | Browser tests only. |

The knowledge-base notes in `kb/seed/` cite their published sources inline.
