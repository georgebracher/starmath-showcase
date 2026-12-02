# How Star Math works

Written for anyone who wants to understand the machinery, or build on it.
Short version: it's three layers. A maths engine that runs for free, a static
app that ships the results, and one small AI feature that is the only part
that costs money to run.

## Layer 1: the engine (free, offline, no AI)

Everything astronomical in Star Math is computed, not collected. There is no
scraping, no data provider, no AI generation, and no database.

- `engine/` is a Python program built on the **Swiss Ephemeris**
  (`pyswisseph`), the same orbital-mechanics library almanacs and professional
  astrology software use.
- Run it and it calculates real planetary positions for every date from
  **1900 to 2100**, plus birth-chart tables, Chiron and Lilith, and the
  rarity numbers (it scans 3,000 years of computed sky to say how often any
  two planets actually line up).
- It writes all of that out as plain data files. That's the whole trick:
  compute once, on a laptop, in minutes. Costs nothing but CPU time.
- `engine/validate.py` checks the shipped ayanamsa table, known sky events
  and the app's own sunrise maths against Swiss Ephemeris on every CI run
  (details in [ENGINE.md](ENGINE.md)).

Because the sky is deterministic, this data never goes stale and never needs
"pulling" from anywhere. Want a different date window or a different format?
Run the exporter again with different settings.

## Layer 2: the app (static files, everything on your phone)

The app is a plain website: HTML, CSS, vanilla
JavaScript, one canvas dial. No framework, no accounts, no ads, no trackers.

- The engine's data files ship with the site. The dial, charts, transits,
  synastry, dashas, panchanga and porondam are all computed **on the phone**
  from those files, in JavaScript, instantly.
- The traditional knowledge is hand-built, not generated: the 27-nakshatra
  attribute tables, the ten porondam agreements, the glossary of ~140
  tap-to-define terms, and 15 researched, fact-checked knowledge-base notes
  on the Sri Lankan tradition.
- Birth data you type stays in the phone's local storage. It is never sent
  to a server. Delete it and it's gone.
- A service worker caches the whole thing, so once loaded it works offline.

One rule ties the maths together: the whole chart follows whichever zodiac
system you pick (tropical, Lahiri, KP, Raman, Fagan/Bradley). Signs,
nakshatras, navamsa and dasha all shift together. No mixed methods.

## Layer 3: the brain (the only part that costs money)

"Ask the sky" is the one AI feature. A question goes to our server, which
sends it to Claude (Anthropic) along with the live sky, the relevant
knowledge-base notes, and, if you asked about a saved person, that person's
computed chart. The answer comes back in plain English.

- This is the only place tokens are spent. Roughly $0.02 to $0.08 per
  answer.
- That's why Starseeds exist: each phone gets 11 questions a day, with a
  global daily backstop behind it, so the free service can't be drained.
- Every answer carries a "flag this answer" link, and nothing about the chat
  is stored server-side beyond what a user chooses to attach to feedback.

Everything else in the app, the dial, every chart, every table, every
glossary entry, costs nothing per use, forever.

## Building another app on this

The reusable assets, cheapest first:

1. **The data files.** The exporter can produce positions, rarity odds and
   chart tables in any shape a new app needs. Free.
2. **The tables and text.** Nakshatra attributes, porondam rules, glossary,
   KB notes. Copy them. Free.
3. **The engine itself.** Fork it, change the window, add bodies. Free.
4. **AI-written content.** If a new app wants readings in a written voice,
   the cheap pattern is a one-off batch job: list every entry the app needs
   (every planet-in-sign, every pairing, whatever), generate the lot with
   Claude once, ship the results as static files. Tens of dollars total,
   then it runs free and offline like everything else.

The expensive pattern to avoid: wiring a second app to a live AI endpoint.
That's ongoing cost and rate-limit plumbing for something a batch job does
once.

What is not on offer, because it doesn't exist: a queryable database, an
astrology data API subscription, or anyone's saved birth charts (those never
leave their phones).

## The safety net

Before anything ships: 237 automated checks (real-browser tests plus server
tests) and engine validation against Swiss Ephemeris, backed by independent
security and privacy reviews. If a checked table and Swiss Ephemeris
ever disagree, the build fails.
