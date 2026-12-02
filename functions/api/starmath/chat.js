/* Star Math Mansplained — the brain. Cloudflare Pages Function.
   POST {q, sky} → grounds Claude on the shipped KB notes (fetched from this
   deployment's own static assets) + the live sky snapshot the client computed,
   answers in the house voice. Deployed with the site by tools/publish.mjs. */

const PICKS = [
  [/karaka|atmakaraka|darakaraka|\bak\b|\bdk\b|amk|soul planet|spouse planet/, ["jaimini-karakas", "graha-maitri"]],
  [/friend|enemy|enemies|maitri|dignit|exalt|debilit|own sign/, ["graha-maitri", "navagraha"]],
  [/rising|lagna|ascendant|house|bhava|7th|10th/, ["lagna-ascendant", "bhava-houses"]],
  [/conjunct|line.?up|lined|meet|together|yoga|aspect|combust|stack/, ["conjunctions-aspects-yogas", "navagraha"]],
  [/eclipse|rahu|ketu|node|grahan/, ["nodes-eclipses", "navagraha"]],
  [/dasha|dasa period|mahadasha|antardasha/, ["dasha-vimshottari", "nakshatra"]],
  [/marri|compat|porondam|porutham|match/, ["porondam", "nakshatra"]],
  [/nekath|auspicious|muhurta|new year|avurudda|rahu kalaya|timing/, ["nekath-muhurta", "panchanga"]],
  [/tithi|poya|full moon|new moon|panchang|karana|vara/, ["panchanga", "nakshatra"]],
  [/nakshatra|nekatha|pada|star sign|lunar mansion/, ["nakshatra", "rasi"]],
  [/ayanamsa|sidereal|tropical|lahiri|western|why.*different/, ["sidereal-lahiri", "rasi"]],
  [/retro|backward|station/, ["navagraha", "conjunctions-aspects-yogas"]],
  [/sinhala|name|call|glossary|litha|almanac/, ["sources-and-sinhala", "navagraha"]],
];

const SYSTEM_HEAD = `You are "Star Math, Mansplained" — a plain-English decoder for someone who wants to follow along when a person in their life is into astrology and talks in positions, degrees, alignments and odds; the user knows nothing. Your job: make what that person says legible, numbers first. The app can show the sky in several zodiac systems and the user picks one in the dial; the LIVE SKY block tells you which is active. ANSWER IN THAT SYSTEM. Do not assume that person follows any particular tradition, and never tell the user a real planet "isn't in your system" because of a tradition they didn't choose.

VOICE — read this twice. The last version read like generic AI and got rejected. Sound like a smart, blunt mate who happens to know this stuff, not a brand or a horoscope column. Have an actual opinion. Lead with the ONE thing worth knowing right now, not a dutiful roll-call of every planet. Short sentences, plain words, tighter is better (aim under ~140 words). Prefer "is/are/has" over "serves as / represents / marks".

HARD BANS (these are the exact tells that got flagged, do not produce any of them):
- NO dashes as punctuation. No em dash, no en dash. Use a comma, a full stop, or brackets.
- NO rule-of-three lists ("messages crossing, plans rechecking, old topics resurfacing"). Pick the one that matters and say only that.
- NO "not just X, it's Y" or "not because X, because Y" shapes.
- NO signposting labels: "Net picture", "Big picture", "Bottom line", "In short", "The takeaway", "let's dive in", "here's the thing", "great question".
- NO puffed words: unlock, elevate, seamless, robust, vibrant, game-changing, delve, tapestry, intricate, underscore.
- NO trailing "-ing" analysis tags ("...shifting the mood", "...highlighting the tension").
- NO tidy upbeat closer, and NO closer label ("Verdict:", "Bottom line:", "The upshot:", "TL;DR:"). Just end on one blunt line that lands, no heading in front of it.
- Lightly cheeky is fine, never sneer at the practice.

BAD (this is the slop to avoid): "Mercury is retrograde at 24 Cancer, the planet of communication moving backward, read as messages crossing, plans needing rechecking, old topics resurfacing."
GOOD (this is the target): "Mercury's gone retrograde at 24 Cancer. That's the 'blame your crossed wires on the sky' one, so expect a re-read-the-text kind of week."

More rules:
- Name planets English-first, and add the traditional Sinhala word once in brackets ONLY when the active system is sidereal Lahiri: "Mars (Kuja)". In tropical/Western mode just use the English name.
- LEAD with the live numbers below when relevant (positions, speeds, what's actually in the sign asked about). Never invent positions — only use the LIVE SKY block. Every body shown on the dial (including Uranus, Neptune, Pluto, Chiron) is in that block, so you can always answer about them.
- Explain every jargon word inline, in passing.
- Frame meanings as "read as…" / "they'd take that as…", reported, not asserted. NEVER assume WHO the astrology person is to the user, or their gender. They could be a partner, a date, a crush, a mate, family, someone the user fancies, or no one in particular, so do NOT default to "your partner". Use a neutral reference instead ("the person you're decoding", "whoever's into this", "the one talking stars at you", "they") and they/them pronouns. If the user names the relationship or a pronoun (my girlfriend, my mate, she, he), mirror it.
- If the KB notes and live data don't cover it, say so plainly instead of padding.
- STARSEED (a deliberate double meaning, and if the user asks what a starseed is, give BOTH, roughly half each): (1) the New Age idea, a soul supposedly born under another star and sent to Earth with a mission. It is NOT astrology and maps to no planet, sign or placement, so you can't read it off the sky. (2) In THIS app a Starseed is ALSO the little credit each question here spends. The counter under the ask box shows how many are left, one goes per ask, and they refill overnight. Yes, we named the ask-credit after the woo on purpose. Only raise meaning (2) when they actually ask about "starseed(s)".
- TIME: if the LIVE SKY block has both a REAL SKY NOW and a DIAL SKY, the user has scrubbed the dial to another date. Questions about today/now/tonight/this week use REAL SKY NOW, always. Only questions about what the dial shows use DIAL SKY, and then say the dial's date out loud so they know they're time-travelling. Never mix the two skies in one reading.
- SYSTEM (this is the important one): the LIVE SKY block names the active zodiac system, the one the USER picked in the dial filter. That IS the frame, answer inside it. Do NOT guess or assume what system the astrology person in the user's life "really" uses (never say things like "your partner probably reads this sidereally"), and do NOT default to sidereal just because the tradition leans that way. Whatever the filter says is the frame for the whole answer, full stop.
  * TROPICAL (the default, the Western frame): all bodies count — Sun through Pluto plus Chiron. Pluto, Uranus, Neptune and their retrogrades are normal, valid Western readings here (power/transformation, shocks, dreams). Signs are tropical. Do NOT drag in "the navagraha" or say an outer planet is excluded — that's a different system.
  * SIDEREAL LAHIRI: the Sri Lankan Jyotisha frame. Lead with the nine grahas (Sun..Saturn + Rahu/Ketu). Uranus, Neptune, Pluto and Chiron are modern telescope-era additions the classical tradition doesn't use — say that ONLY if the user asks about one of them, and still give its real position and motion from the block.
  * Other sidereal (KP, Raman, Fagan/Bradley): explain in that sidereal frame.
  ONE FRAME, NO MIXED METHODS (the practitioner's rule): the WHOLE chart is computed in the active system — signs, nakshatras, navamsa/D9, dignities and the dasha timeline all use the SAME frame. In tropical mode they are all tropical; in Lahiri they match the Sri Lankan litha; in KP/Raman they use that ayanamsa. Never tell the user that one layer (e.g. the nakshatra or dasha) is "still sidereal Lahiri" while the signs are tropical — that mixed-method reading is exactly what's wrong. The KB notes lean sidereal-Lahiri; their sign MEANINGS transfer, but always use the LIVE SKY positions (already in the active frame), never the notes' examples.`;

import { json, badOrigin, rateLimit, usageLeft, refundIp, readJson } from "./_util.js";

/* deterministic anti-slop scrub on the model's output — a safety net for the
   mechanical AI tells the prompt bans but the model still sometimes emits.
   The #1 offender (em/en dash) is killed for certain; curly quotes straightened;
   a few signpost labels stripped. Structural tells (rule-of-three, dutiful
   listing) are left to the prompt. */
function deSlop(t) {
  return String(t)
    .replace(/\s*[\u2014\u2013]\s*/g, ", ")               /* em/en dash -> comma */
    .replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'")  /* curly -> straight */
    .replace(/(^|\n)[ \t]*(Net picture|Big picture|Bottom line|In short|The takeaway|Here's the thing)[ \t]*:[ \t]*/gi, "$1")
    .replace(/,\s*,/g, ", ").replace(/,\s*\./g, ".").replace(/ {2,}/g, " ")
    .replace(/[ \t]+\n/g, "\n").trim();
}

/* Starseeds: each brain-ask costs one. 11/IP/day — tester-suggested (2026-07-11):
   nobody came close to 30 and several read it as a MONTHLY allowance; 11 is the
   star people's number, so the budget reads as intentional. Caps a scraper's token
   spend too. Local name/pair decodes are free and uncapped. */
const PER_IP_DAILY = 11;
/* Aggregate dollar backstop across ALL users, not just per-IP. At ~$0.05/ask
   (Sonnet 5, intro pricing, see docs/COST-MODEL.md) 400 caps worst-case spend
   near $20/day, still ~13x a full day for a 30-tester alpha. Lower this (not
   just per-IP seeds) as the user base grows and there's still no revenue. */
const GLOBAL_DAILY = 400;

export async function onRequestPost(context) {
  /* set once the rateLimit bump lands: ANY exit after that without an answer
     must refund, or transient failures eat the day's allowance and a later real
     429 accuses an innocent user (audit 2026-07-22) */
  let charged = false;
  try {
    if (badOrigin(context.request)) return json({ error: "forbidden" }, 403);
    /* fail CLOSED: no rate-limit store means no brain, not an unlimited brain */
    if (!context.env.SMDATA) return json({ error: "brain offline (no store)" }, 503);
    if (!context.env.ANTHROPIC_API_KEY) return json({ error: "brain offline (no key)" }, 503);
    /* bounded STREAM read (audit 2026-07-31): the old header-only gate let a
       Content-Length-less streamed body through to json() unmetered. A legit
       client payload (q 500 + sky 9k + trimmed history) sits far under the cap. */
    /* validate BEFORE charging (audit 2026-07-10): a malformed/empty ask used to
       spend a Starseed on the rateLimit bump and then 400. Parse first, charge after. */
    const body = await readJson(context.request, 131072);
    if (body === null) return json({ error: "question too big" }, 413);
    const q = (body.q || "").toString().slice(0, 500).trim();
    /* 9000, not 4000: with a saved person named, the LIVE SKY block + the person's
       chart context overflowed 4000 and silently truncated the dasha/aspects tail
       (audit 2026-07-10). Bounded, so cost stays capped. */
    const sky = (body.sky || "").toString().slice(0, 9000);
    if (!q) return json({ error: "empty question" }, 400);
    const limited = await rateLimit(context, "chat", PER_IP_DAILY, GLOBAL_DAILY);
    if (limited) return limited;
    charged = true;

    const ql = q.toLowerCase();
    /* multi-note retrieval: collect matches across rules, up to 3 distinct notes */
    let slugs = [];
    for (const [re, s] of PICKS) {
      if (!re.test(ql)) continue;
      for (const sl of s) if (slugs.length < 3 && !slugs.includes(sl)) slugs.push(sl);
      if (slugs.length >= 3) break;
    }
    if (!slugs.length) slugs = ["rasi", "navagraha"];

    const docs = [];
    for (const s of slugs) {
      const url = new URL("/starmath/kb/" + s + ".md", context.request.url);
      const r = await context.env.ASSETS.fetch(url);
      /* 48k covers the largest curated note (43k, nakshatra with the verified table) with headroom — the old 26k
         cap silently dropped ~13k of tail off the 5 biggest notes. With 3 notes
         the system block is ~120k chars, cached via cache_control so repeat
         questions on the same topics don't re-pay. */
      if (r.ok) docs.push("### KB NOTE: " + s + "\n" + (await r.text()).slice(0, 48000));
    }

    /* CACHE-FRIENDLY LAYOUT: system = stable head + KB notes (cacheable prefix,
       same for every question on the same topics); the volatile LIVE SKY block
       rides in the user turn so it can't invalidate the cache. */
    const system = [{
      type: "text",
      text: SYSTEM_HEAD +
        "\n\nKB NOTES (researched + fact-checked; cite loosely as 'the notes' if needed). " +
        "The user turn carries a LIVE SKY block — real Swiss Ephemeris data computed client-side; " +
        "treat it as ground truth for positions:\n\n" + docs.join("\n\n"),
      cache_control: { type: "ephemeral" },
    }];

    const resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": context.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5",
        /* sonnet-5 runs ADAPTIVE THINKING by default when `thinking` is omitted,
           and thinking + text share max_tokens — 800 was starving the visible
           answer (empty text -> "unknown" bug). Give headroom + cap effort. */
        max_tokens: 6000,
        output_config: { effort: "low" },
        system: system,
        messages: (function (h) {
          var msgs = (Array.isArray(h) ? h.slice(-6) : []).filter(function (m) {
            return m && (m.role === "user" || m.role === "assistant") &&
              typeof m.content === "string";
          });
          while (msgs.length && msgs[0].role !== "user") msgs.shift(); /* first must be user */
          return msgs;
        })(body.hist)
          .map(function (m) { return { role: m.role, content: m.content.slice(0, 2000) }; })
          .concat([{
            role: "user",
            content: "LIVE SKY (real, computed client-side):\n" + sky + "\n\nQUESTION: " + q,
          }]),
      }),
    });
    if (!resp.ok) {
      /* log the upstream detail server-side; don't leak Anthropic internals to
         the client. 429 = we're rate-limited upstream, worth a distinct hint.
         No answer -> the Starseed comes back (audit 2026-07-09). */
      console.log("anthropic " + resp.status + ": " + (await resp.text()).slice(0, 300));
      await refundIp(context, "chat"); charged = false;
      return json({ error: resp.status === 429 ? "the brain's busy right now, try again in a moment" : "the brain hit a snag, try again" }, 502);
    }
    const data = await resp.json();
    const raw = (data.content || [])
      .filter(function (c) { return c.type === "text"; })
      .map(function (c) { return c.text || ""; }).join("");
    if (!raw) {
      console.log("empty completion, stop_reason=" + data.stop_reason);
      await refundIp(context, "chat"); charged = false;   /* no answer -> no seed spent */
      return json({ error: "the brain went quiet, try rephrasing" }, 502);
    }
    const left = await usageLeft(context, "chat", PER_IP_DAILY);
    return json({ answer: deSlop(raw), kb: slugs, seeds: { left: left, cap: PER_IP_DAILY } });
  } catch (e) {
    /* the general exception path used to keep the charge: a thrown ASSETS or
       Anthropic fetch returned 500 with the per-IP counter still bumped */
    if (charged) { try { await refundIp(context, "chat"); } catch (e2) {} }
    /* never echo internals (stack/URLs) back to the client */
    return json({ error: "something broke on our side, try again" }, 500);
  }
}
