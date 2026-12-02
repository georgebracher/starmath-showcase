# Architecture

Star Math is a static progressive web app with a thin serverless edge. Everything
astronomical is computed ahead of time or on the phone; the server exists only for the
features that cannot run on a device: the AI question box, feedback, anonymous metrics,
error reports and push notifications.

## Components

```mermaid
flowchart TB
  subgraph Device["User's phone or browser"]
    UI["web/index.html<br/>app.js, people.js, decoder.js, ui-shell.js"]
    MATH["astro-core.js, natal.js, dasha.js,<br/>panchanga.js, nekath.js, porondam.js"]
    DATA["web/data/*.js<br/>sky-core (boot), sky (lazy), rarity, tables"]
    LS[("localStorage<br/>sm_people, sm_me, sm_checks, settings")]
    CS[("Cache Storage<br/>sm-store mirror, sm-rt-vNN runtime cache")]
    SW["sw.js<br/>offline cache + push display"]
    UI --> MATH --> DATA
    UI <--> LS
    UI <--> CS
    SW <--> CS
  end

  subgraph Pages["Cloudflare Pages project"]
    STATIC["Static assets<br/>/starmath/*, kb/*.md"]
    CHAT["/api/starmath/chat"]
    FB["/api/starmath/feedback"]
    ERR["/api/starmath/errors"]
    MET["/api/starmath/metrics"]
    PUSH["/api/starmath/push"]
    UTIL["_util.js<br/>origin check, body caps,<br/>rate limits, token checks"]
  end

  subgraph Worker["push-sender Worker (cron hourly)"]
    CRON["scheduled()"]
    DO["SeedCounter<br/>Durable Object"]
  end

  R2[("R2 bucket<br/>SMDATA")]
  ANT["Anthropic<br/>Messages API"]
  WP["Browser push services<br/>FCM, Mozilla, Apple, WNS"]
  MAIL["Email Routing<br/>send_email binding"]

  UI -- "GET" --> STATIC
  UI -- "POST JSON" --> CHAT & FB & ERR & MET & PUSH
  CHAT & FB & ERR & MET & PUSH --> UTIL
  UTIL -- "counters" --> DO
  UTIL -. "fallback counters" .-> R2
  CHAT -- "KB notes" --> STATIC
  CHAT --> ANT
  FB & ERR & MET & PUSH --> R2
  CRON --> R2
  CRON --> WP --> SW
  CRON --> MAIL
```

| Component | Responsibility | Code |
|---|---|---|
| App shell | Layout, sheets, feedback form, error capture, first-run intro | `web/index.html`, `web/ui-shell.js` |
| Dial | Canvas sky dial, scrubbing, playback, zodiac and theme switching | `web/app.js`, `web/starfield.js` |
| Astronomy core | Interpolation of the sky grid, angular separation, ayanamsa frames | `web/astro-core.js`, `web/data/` |
| Charts | Natal chart, houses, nakshatras, navamsa, dasha, synastry, saved people | `web/natal.js`, `web/dasha.js`, `web/people.js` |
| Almanac | Panchanga, nekath, Rahu Kalaya, sunrise and sunset | `web/panchanga.js`, `web/nekath.js`, `web/sky-today.js` |
| Compatibility | Ten-agreement porondam | `web/porondam.js` |
| Question box | Builds the grounded prompt, renders answers, Starseed allowance | `web/decoder.js` |
| Offline | Runtime cache, stale-while-revalidate, push display | `web/sw.js` |
| Server functions | Five endpoints sharing one security layer | `functions/api/starmath/` |
| Scheduled Worker | Daily push, digest email, SeedCounter Durable Object | `push-sender/worker.js` |
| Data engine | Swiss Ephemeris exports and validation | `engine/` |
| Deploy tooling | One-command setup and publish for any Cloudflare account | `tools/` |

## Key design decisions

**Precompute the sky, ship it as data.** Planetary positions are deterministic, so the
engine samples them once (1900 to 2100) with speed-scaled steps that keep linear
interpolation error under about 0.1 degree. The client never runs an ephemeris for the
dial. See [ENGINE.md](ENGINE.md).

**Two-stage data load.** The app boots on `sky-core.js` (about 280 KB, a ten-year window
around now) and fetches the full 5.6 MB grid during idle time. The swap is refused unless
both files carry the same dataset generation id, so a stale cached file from an older
deploy can never mix with a newer one.

**No accounts, no server-side charts.** Saved people live in localStorage, mirrored into
Cache Storage so iOS home-screen installs (which get a separate localStorage) can recover
them. A chart leaves the device only through a user action.

**One zodiac frame per chart.** Every chart element follows the selected system. The
almanac is the deliberate exception: it describes the day, not the person, and the
tradition computes it in sidereal Lahiri.

**Same-origin, zero-config hosting.** The server accepts requests whose Origin matches the
request's own host, so the same build works on a custom domain, `*.pages.dev` and every
preview deploy without a hostname list.

## Trust boundaries and security controls

| Boundary | Control | Where |
|---|---|---|
| Browser to functions | Same-origin check on Origin and Referer for every POST and DELETE | `_util.js` `badOrigin` |
| Request size | Per-endpoint byte caps, 413 when exceeded (chat 128 KB, feedback 1.6 MB with voice, others 8 to 16 KB) | `_util.js` `readJson` |
| Abuse and spend | Per-IP and global daily caps on every endpoint; chat 11 per device and 400 site-wide; a refund when a charged call fails | `_util.js`, `chat.js` |
| IP handling | Only a truncated SHA-256 of the IP (IPv6 cut to /64) is used as a counter key | `_util.js` |
| Report endpoints | SHA-256 constant-time token comparison; wrong guesses are themselves rate-limited | `_util.js` `tokenOk`, `tokenFail` |
| Push subscriptions | Endpoint host must be a known push service | `push.js` |
| AI output | Answers carry a "flag this answer" link into feedback | `decoder.js` |
| Response headers | JSON with `nosniff`, `no-referrer`, `no-store`; site CSP and headers in `deploy-headers` | `_util.js`, `deploy-headers` |
| Secrets | Cloudflare secret store only; deploy refuses unfilled placeholders | `tools/site.mjs` |
| Client errors | Only errors from the app's own scripts are reported, at most three per session | `ui-shell.js` |

## Caching and release safety

- The service worker has no precache list. Navigations are network-first with an offline
  fallback; other same-origin assets under `/starmath` are stale-while-revalidate, and
  older `?v=` copies of the same path are pruned. `/api/` is never cached.
- Each deploy stamps `?v=<epoch>` on script and style references, so phones fetch new code.
- `RT` in `web/sw.js` names the runtime cache. A lock file (`test/sw-generation.json`)
  hashes every shipped web asset; changing an asset without bumping `RT` fails the tests.

## Hosting footprint

| Resource | Binding | Purpose |
|---|---|---|
| Pages project | n/a | Static site plus Functions |
| R2 bucket | `SMDATA` | Feedback, voice notes, errors, metrics, push subscriptions, fallback counters, digest cursor |
| Durable Object `SeedCounter` | `SMCOUNT` on Pages | Atomic daily counters and the ticket sequence |
| Worker `push-sender` | cron `0 * * * *` | Daily push and the digest email |
| Email Routing | `NOTIFY` (`send_email`) | Feedback and error digest to the owner |
