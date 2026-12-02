# Data model

Star Math has no relational database. State lives in three places:

1. **On the device:** localStorage and Cache Storage hold every person's birth data, saved
   date-checks and settings. Nothing here is ever stored on a server.
2. **In R2:** one bucket of JSON objects for feedback, error reports, anonymous metrics,
   push subscriptions and the digest cursor.
3. **In a Durable Object:** `SeedCounter` holds atomic daily counters and the feedback
   ticket sequence.

The generated sky tables in `web/data/` are read-only reference data, covered in
[ENGINE.md](ENGINE.md). Machine-readable JSON Schemas for every record below are in
[`schema/`](../schema/).

## Entity relationship diagram

```mermaid
erDiagram
  PERSON ||--o{ DATE_CHECK : "personSig"
  PERSON |o--o| ME_MARKER : "signature"
  PERSON ||--o{ SHARE_LINK : "encoded into"
  BACKUP_FILE ||--|{ PERSON : contains
  BACKUP_FILE ||--o{ DATE_CHECK : contains
  BACKUP_FILE |o--o| ME_MARKER : contains
  SETTINGS ||--|| DEVICE : "per origin"
  PERSON }o--|| DEVICE : "stored on"
  PUSH_SUBSCRIPTION |o--|| DEVICE : "registered by"
  FEEDBACK_TICKET |o--o| VOICE_NOTE : "voice key"
  FEEDBACK_TICKET }o--|| TICKET_SEQUENCE : "id from"
  DIGEST_CURSOR ||--o{ FEEDBACK_TICKET : "seen"
  DIGEST_CURSOR ||--o{ ERROR_REPORT : "seen"
  RATE_COUNTER }o--|| DEVICE : "hashed IP"

  PERSON {
    string id "p + base36 time + 6 random, device-local"
    string name "1-40 chars, required"
    int y "1900-2100, required"
    int mo "1-12"
    int d "1-31"
    int hh "0-23"
    int mm "0-59"
    float lat "-90 to 90"
    float lon "-180 to 180"
    int tz "minutes, -720 to 840"
    string place "0-40 chars"
    string zone "IANA id, optional"
  }
  ME_MARKER {
    string signature "name|y|mo|d|hh|mm|lat*100|lon*100"
  }
  DATE_CHECK {
    string id
    string personSig "signature of the person"
    string act "NEKATH activity key"
    string ds "YYYY-MM-DD"
    string de "YYYY-MM-DD or empty"
    string placeKey "PLACES key"
    string label "0-60 chars"
    int savedAt "ms epoch"
  }
  SHARE_LINK {
    string fragment "#p= base64 JSON of PERSON without id"
  }
  BACKUP_FILE {
    int v "1"
    string app "star-math"
    string exported "ISO time"
  }
  SETTINGS {
    string sm_zodiac "tropical, lahiri, kp, raman, fagan"
    string sm_theme
    string sm_audio
    json sm_seeds "day, left"
  }
  DEVICE {
    string origin "localStorage is per origin"
  }
  PUSH_SUBSCRIPTION {
    string key "starmath-push/<24 hex>.json"
    string endpoint "https, known push host"
    json keys "p256dh, auth"
    string tz "IANA zone"
    string t "ISO time"
    string lastSent "local YYYY-MM-DD, optional"
  }
  FEEDBACK_TICKET {
    string key "starmath-feedback/<day>/<ms>-<rand>.json"
    int id "sequence number"
    string status "open or resolved"
    string disposition "new, planned, parked, declined, shipped"
    string text "0-4000"
    string contact "0-120"
    string state "app snapshot, 0-4000"
    string voice "voice note key or empty"
    string ua "0-200"
    string t "ISO time"
  }
  VOICE_NOTE {
    string key "starmath-feedback-voice/<day>/<stamp>.webm"
    bytes audio "audio/webm"
  }
  ERROR_REPORT {
    string key "starmath-errors/<day>/<hash16>.json"
    string msg "0-500"
    string src "0-200"
    string state "0-4000"
    int count "same-day repeats"
    string first "ISO time"
    string last "ISO time"
  }
  METRICS_BATCH {
    string key "starmath-metrics/<day>/<ms>-<rand>.json"
    json events "list of t, n"
  }
  RATE_COUNTER {
    string key "starmath-rl/<day>/<name>-ip-<hash> or -GLOBAL"
    int count
  }
  TICKET_SEQUENCE {
    string key "starmath-feedback-seq"
    int cur
  }
  DIGEST_CURSOR {
    string key "starmath-ops/notify-cursor.json"
    json seen "object keys already emailed"
    string t "ISO time"
  }
```

People and date-checks are linked by a **signature** (name, birth date and time, and
rounded coordinates), not by id. Ids are device-local and re-minted on every import, so a
signature is the only identity that survives a backup, a share link or a move between
origins. The "me" marker uses the signature for the same reason, and so that an imported
chart can never claim to be the device owner.

`METRICS_BATCH` has no relationship to anything: it carries only event names and counts.

## On-device storage

### localStorage keys

| Key | Shape | Notes |
|---|---|---|
| `sm_people` | JSON array of PERSON, at most 200 | Written on every change; mirrored to Cache Storage |
| `sm_me` | signature string | Points at the owner's chart; purged if that person is deleted |
| `sm_checks` | JSON array of DATE_CHECK, at most 30 | Pruned when their person is deleted |
| `sm_people_salvage` | raw string, up to 20,000 chars | Written once if `sm_people` is ever unparseable, so data is never silently lost |
| `sm_seeds` | `{day, left}` | Client mirror of the chat allowance; the server is authoritative |
| `sm_zodiac` | `tropical`, `lahiri`, `kp`, `raman` or `fagan` | Default `tropical` |
| `sm_theme`, `sm_theme_userset` | theme name, `"1"` | Theme follows the owner's sign until picked by hand |
| `sm_audio`, `sm_intro_seen`, `sm_ioshint_dismissed` | `"1"` or `"0"` | UI flags |
| `sm_push_on`, `sm_push_del_retry`, `sm_push_dark` | flags, pending endpoint | Push state; a failed unsubscribe is retried |
| `sm_handover_note`, `sm_handover_push` | count, flag | Set after charts arrive from another origin |

### Cache Storage

| Cache | Entries | Purpose |
|---|---|---|
| `sm-store` | `/sm/people`, `/sm/me`, `/sm/push-notes` | Mirror of the people list (iOS home-screen apps get a separate localStorage but share Cache Storage) and the next days' notification text |
| `sm-rt-vNN` | site assets | Service worker runtime cache, replaced on each `RT` bump |

The app also requests persistent storage (`navigator.storage.persist()`) so the browser is
less likely to evict charts.

### Validation

Every record that enters from outside (the form, a share link, a backup file, a hand-over)
passes `clean()` in `web/people.js`: strings are stripped of control characters and angle
brackets and length-capped, numbers are clamped to the ranges in the ERD, and a record
without a name or a finite year is rejected. Records stored by the app itself are trusted
on load.

## Server storage (R2, binding `SMDATA`)

| Prefix | Writer | Reader | Retention |
|---|---|---|---|
| `starmath-feedback/<day>/` | `POST /feedback` | report GET, Worker digest | Kept until deleted by hand |
| `starmath-feedback-voice/<day>/` | `POST /feedback` | report GET `?voice=` | Kept until deleted by hand |
| `starmath-errors/<day>/` | `POST /errors` (same-day repeats increment `count`) | report GET, Worker digest | Kept until deleted by hand |
| `starmath-metrics/<day>/` | `POST /metrics` | report GET | Kept until deleted by hand |
| `starmath-push/` | `POST /push`, Worker sets `lastSent` | Worker | Deleted on unsubscribe or a 404/410 from the push service |
| `starmath-rl/<day>/` | `_util.js` fallback only | `_util.js` | Fallback path when the Durable Object is unavailable; no lifecycle rule |
| `starmath-feedback-seq` | `_util.js` fallback only | `_util.js` | Permanent |
| `starmath-ops/notify-cursor.json` | Worker | Worker | Overwritten each digest |

Report GETs read at most 30 days and never delete. A bucket lifecycle rule is the
recommended way to expire feedback, errors and metrics in a long-running deployment.

## Durable Object: `SeedCounter`

One instance (`idFromName("v1")`), defined in `push-sender/worker.js` and bound to the
Pages project as `SMCOUNT`. It is addressed with `POST https://counter/<op>` and a JSON
body.

| Op | Body | Returns | Use |
|---|---|---|---|
| `bump` | `{key, limit}` | `{ok, cur}` | Atomic increment that refuses past `limit`; arms a daily alarm |
| `refund` | `{key}` | `{ok, cur}` | Gives back a charged unit when a downstream call fails |
| `next` | `{key, floor}` | `{id}` | Next ticket number, never below `floor` |
| `peek` | `{key}` | `{cur}` | Remaining allowance for the UI |

The alarm runs daily and deletes counter keys dated before yesterday, so hashed-IP counters
live for about a day. The ticket sequence key is undated and permanent.

## Migrations

There is no database, so there are no SQL migrations. Stored formats evolve through
in-code upgrades, all idempotent and run on read:

| Upgrade | Trigger | Code |
|---|---|---|
| Mint ids for legacy people saved before ids existed, then save back | `load()` finds a record without `id` | `web/people.js` |
| `sm_zodiac = "sidereal"` becomes `lahiri` | settings read at boot | `web/app.js` |
| Salvage an unparseable people list to `sm_people_salvage` and start empty | `load()` parse failure | `web/people.js` |
| Restore the people list from Cache Storage | localStorage empty, mirror present | `web/people.js` `hydrateFromCache` |
| Re-number feedback tickets that predate the sequence | admin `backfill` POST | `functions/api/starmath/feedback.js` |
| Drop old runtime caches | service worker `activate` with a new `RT` | `web/sw.js` |
| Refuse a full sky grid from a different dataset generation | `SMUpgradeSky` gen mismatch | `web/app.js`, `web/data/sky-loader.js` |

The backup file carries `v: 1` for future format changes; the importer currently requires
only a `people` array and validates every record, so older and newer files both load.
