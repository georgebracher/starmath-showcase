# Workflows

Each flow below is drawn from the code it describes. File references point at where the
behaviour lives.

## 1. App boot and lazy sky load

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant SW as Service worker
  participant P as Pages (static)
  B->>SW: GET /starmath/ (navigation)
  SW->>P: network first
  P-->>SW: index.html (?v= stamped asset refs)
  SW-->>B: page (cached copy if offline)
  B->>SW: app scripts + data/sky-core.js
  SW-->>B: stale-while-revalidate
  Note over B: dial renders on the ~280 KB core window (now -2y, ~10y)
  B->>B: requestIdleCallback
  B->>SW: GET data/sky.js (5.6 MB, 1900-2100)
  SW-->>B: full grid
  B->>B: SMUpgradeSky checks gen id matches core
  alt same generation
    B->>B: swap arrays in place, fire sm:skyfull
  else different generation (stale cache)
    B->>SW: retry with ?fresh= cache buster
  end
  Note over B: after 4 failed tries the app keeps running on the core window
```

Code: `web/sw.js`, `web/data/sky-loader.js`, `web/app.js` (`SMUpgradeSky`).

## 2. Saving and viewing a chart (entirely on the device)

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant F as People form
  participant PJ as people.js
  participant LS as localStorage
  participant CS as Cache Storage
  participant N as natal.js
  U->>F: name, date, time, place
  F->>PJ: submit
  PJ->>PJ: clean() clamps and sanitises, mint device id
  PJ->>PJ: duplicate check by signature, cap 200
  PJ->>LS: save sm_people (and sm_me if "this is me")
  PJ->>CS: mirror to sm-store /sm/people
  U->>PJ: open chart
  PJ->>PJ: IANA zone to UTC instant (DST-correct)
  PJ->>N: computeChart(utc, lat, lon)
  N-->>PJ: lagna, MC, houses, bodies, nakshatras
  PJ->>PJ: shift into the selected zodiac frame
  PJ-->>U: chart sheet, dial shows birth sky
```

Computed charts are never stored; they are recomputed from the record when needed.

## 3. Ask the sky (the one paid call)

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant D as decoder.js
  participant C as /api/starmath/chat
  participant DO as SeedCounter
  participant A as Pages assets (kb/*.md)
  participant AN as Anthropic API
  U->>D: question
  D->>D: build sky summary (frame, live sky, panchanga, dial date)
  D->>D: add rarity odds and derived charts of any saved person named in the question
  D->>C: POST {q, sky, hist (last 6)}
  C->>C: origin check, 128 KB cap, validate fields
  C->>DO: bump per-IP (11/day) and global (400/day)
  alt over a cap
    C-->>D: 429 (global trip refunds the per-IP unit)
  else allowed
    C->>A: fetch up to 3 matching KB notes
    C->>AN: system prompt + KB (prompt-cached) + live sky + question
    alt success
      AN-->>C: answer
      C-->>D: {answer, kb, seeds: {left, cap}}
      D-->>U: plain-English answer + "flag this answer"
    else upstream or internal error
      C->>DO: refund
      C-->>D: 502 or 500, no internals
    end
  end
```

Raw birth date, time and coordinates are not sent; a named person's derived chart is, once,
to answer the question. Code: `web/decoder.js`, `web/people.js` (`personContext`),
`functions/api/starmath/chat.js`, `functions/api/starmath/_util.js`.

## 4. Feedback and the digest email

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant UI as ui-shell.js
  participant FB as /api/starmath/feedback
  participant DO as SeedCounter
  participant R2 as R2
  participant W as push-sender (hourly)
  participant M as Email Routing
  actor O as Owner
  U->>UI: text and/or voice note (90 s max)
  UI->>UI: attach app snapshot SMState (names stripped, 4000 chars max)
  UI->>FB: POST {text, contact, audio, state}
  FB->>DO: rate limit (10 per IP, 500 global per day)
  FB->>DO: next ticket id
  opt voice note
    FB->>R2: put starmath-feedback-voice/<day>/<stamp>.webm
  end
  FB->>R2: put starmath-feedback/<day>/<ms>-<rand>.json
  FB-->>UI: {ok, id}
  W->>R2: list feedback + errors for yesterday and today
  W->>R2: read notify cursor
  alt new items
    W->>M: one email, up to 20 items
    W->>R2: advance cursor after a successful send
  end
  M-->>O: digest
  O->>FB: GET ?report=<token> (list, one ticket, or voice)
  O->>FB: POST {report, id, disposition, solve, category} (triage)
```

## 5. Client error reporting

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant UI as ui-shell.js
  participant E as /api/starmath/errors
  participant R2 as R2
  B->>UI: error or unhandledrejection
  UI->>UI: own-origin scripts only, dedupe on first 80 chars, max 3 per session, online only
  UI->>E: POST {msg, src, state}
  E->>E: rate limit (30 per IP, 1500 global), 16 KB cap
  E->>R2: get starmath-errors/<day>/<hash(msg|src)>.json
  alt seen today
    E->>R2: put with count + 1, longest state kept
  else new
    E->>R2: put new record
  end
```

## 6. Daily push notification

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant PJ as push.js (client)
  participant P as /api/starmath/push
  participant R2 as R2
  participant W as push-sender (cron 0 * * * *)
  participant PS as Push service
  participant SW as Service worker
  U->>PJ: turn on daily nudge
  PJ->>PJ: PushManager.subscribe (VAPID public key)
  PJ->>PJ: stash the next days' notification text in sm-store
  PJ->>P: POST {sub, tz}
  P->>P: endpoint host must be a known push service, tz validated
  P->>R2: put starmath-push/<sha256(endpoint)[:24]>.json
  loop every hour
    W->>R2: list starmath-push/
    W->>W: local hour in sub.tz between 08:00 and 10:59, not sent today
    W->>PS: empty-body push, VAPID ES256 JWT, TTL 1 day
    alt 404 or 410
      W->>R2: delete subscription
    else delivered
      W->>R2: set lastSent to the local date
    end
  end
  PS->>SW: push event
  SW->>SW: read today's note from sm-store
  SW-->>U: notification (tag sm-daily)
```

The push carries no payload, so nothing about the user travels through the push service;
the text comes from the device's own cache.

## 7. Moving charts: share link, backup, hand-over

```mermaid
flowchart LR
  P[("sm_people on device A")] -->|"share ↗"| L["#p=base64(JSON person, no id)"]
  L -->|"opened on device B"| C1["clean() + duplicate/cap check + confirm"]
  P -->|"Backup"| F["star-math-charts-YYYY-MM-DD.json<br/>{v:1, app, exported, people, me, checks}"]
  F -->|"Restore (512 KB max)"| C2["importAll: clean() each, new ids, merge, never replace"]
  P -->|"old origin forwards"| H["#handover=base64url<br/>{app, backup, settings, pushWasOn}"]
  H --> C2
  C1 --> Q[("sm_people on device B")]
  C2 --> Q
```

URL fragments are never sent to a server; the receiving browser decodes them. Code:
`web/people.js`, `web/backup.js`, `web/handover.js`.

## 8. Data regeneration and release

```mermaid
flowchart TB
  A["engine change"] --> B["python3 engine/fetch_ephe.py<br/>pinned seas_18.se1, SHA-1 checked"]
  B --> C["python3 engine/export_web_data.py<br/>web/data/sky.js + gen id"]
  C --> D["node tools/slice-sky-core.mjs<br/>sky-core.js, verified against full grid"]
  D --> E["bump RT in web/sw.js<br/>node tools/update-sw-lock.mjs"]
  E --> F["npm test<br/>112 function + 125 browser checks"]
  F --> G["npm run probes<br/>tables vs Swiss Ephemeris"]
  G --> H["npm run deploy<br/>tests again, stage, wrangler pages deploy"]
```

Other tables (`rarity.js`, `ayanamsa.js`, `apogee.js`, `chiron.js`) come from
`engine/export_rarity.py` and `engine/export_tables.py`, run by hand when their inputs
change.

## 9. First deploy to a new Cloudflare account

```mermaid
sequenceDiagram
  autonumber
  actor O as Operator
  participant S as tools/setup.mjs
  participant WR as Wrangler
  participant CF as Cloudflare
  O->>S: npm run setup
  S->>WR: whoami, or login
  S->>O: five questions, Anthropic key (hidden prompt)
  S->>S: VAPID P-256 key pair (once), two report tokens
  S->>WR: r2 bucket create
  S->>WR: deploy push-sender Worker (retry without email if needed)
  S->>WR: secret put VAPID_PRIVATE, VAPID_PUBLIC
  S->>WR: pages project create
  S->>WR: pages secret put SM_REPORT_TOKEN, SM_METRICS_TOKEN, ANTHROPIC_API_KEY
  S->>O: print report tokens once
  S->>WR: stage site, pages deploy --branch=main
  WR->>CF: live
  S->>O: remaining dashboard steps: custom domain, Email Routing
```
