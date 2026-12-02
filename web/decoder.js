/* Star Math decoder: "they said ___" → real geometry + honest odds + the
   chat brain, plus the rare-events feed (which renders decode cards). The
   today-card/sky-diary live in sky-today.js; page chrome (coach, keyboard,
   scrim, tour, feedback box) lives in ui-shell.js — split 2026-07-07 after
   the audit flagged the accretion. Cross-module interface: window.SMDecode. */
(function () {
  "use strict";
  var SM = window.SM, R = window.RARITY;
  if (!SM) return;   /* sky data failed to load -> app.js shows a reload prompt; don't throw on SM.SIGNS */

  var ALIASES = {
    sun: ["sun", "ravi", "surya", "suriya"],
    moon: ["moon", "sandu", "chandra", "handa"],
    mercury: ["mercury", "budha", "buda"],
    venus: ["venus", "sikura", "shukra", "sukra"],
    mars: ["mars", "kuja", "angaraka", "mangala"],
    jupiter: ["jupiter", "guru", "brahaspathi", "brihaspati"],
    saturn: ["saturn", "senasuru", "shani", "sani"],
    rahu: ["rahu"], ketu: ["ketu"], chiron: ["chiron", "wounded healer"],
    uranus: ["uranus"], neptune: ["neptune"], pluto: ["pluto"]
  };
  var SIGN_ALIASES = {};
  SM.SIGNS.forEach(function (s, i) {
    SIGN_ALIASES[s.en.toLowerCase()] = i;
    SIGN_ALIASES[s.si.toLowerCase()] = i;
  });

  var jdToStr = window.SMCore.jdToStr;
  var lonGap = window.SMCore.angGap;   /* unsigned longitude separation, 0..180 */
  function trueGap(k1, k2, jd) {       /* true lon+lat separation via shared core */
    var p1 = SM.bodyAt(k1, jd), p2 = SM.bodyAt(k2, jd);
    return window.SMCore.angSep(p1.lon, SM.latAt(k1, jd), p2.lon, SM.latAt(k2, jd));
  }
  /* next local minimum of the dial gap, daily steps then hourly refine */
  function nextMeet(k1, k2, fromJD) {
    var prev = null, falling = false;
    for (var jd = fromJD; jd <= SM.window.jd1; jd += 1) {
      var g = lonGap(SM.bodyAt(k1, jd).lon, SM.bodyAt(k2, jd).lon);
      if (prev !== null) {
        if (g < prev) falling = true;
        else if (falling && g > prev) {          /* passed a minimum yesterday */
          var best = { jd: jd - 1, g: prev };
          for (var h = -24; h <= 24; h++) {
            var j2 = jd - 1 + h / 24;
            var v = lonGap(SM.bodyAt(k1, j2).lon, SM.bodyAt(k2, j2).lon);
            if (v < best.g) best = { jd: j2, g: v };
          }
          return best;
        }
      }
      prev = g;
    }
    return null;
  }
  function verdict(retYr) {
    if (retYr == null) return ["off the charts", 99];
    if (retYr < 1.5) return ["Everyday", 8];
    if (retYr < 8) return ["Ordinary", 26];
    if (retYr < 30) return ["Uncommon", 45];
    if (retYr < 75) return ["Rare", 63];
    if (retYr < 200) return ["Very rare", 80];
    return ["Historic", 93];
  }
  function pct(retYr) {
    if (!retYr) return "";
    /* Poisson chance of at least one in a year, not the 1/T linear approx —
       so a short-period pair can't read an impossible ">100%". */
    var p = 100 * (1 - Math.exp(-1 / retYr));
    return p >= 10 ? p.toFixed(0) : p >= 1 ? p.toFixed(1) : p.toFixed(2);
  }
  function nameOf(k) {
    var p = SM.bodyAt(k);
    return p.en + " <span class='si'>(" + p.si + ")</span>";
  }

  function decodePair(k1, k2) {
    var jd = SM.getJD();
    var p1 = SM.bodyAt(k1, jd), p2 = SM.bodyAt(k2, jd);
    var dial = lonGap(p1.lon, p2.lon), sky = trueGap(k1, k2, jd);
    var rel = Math.abs(p1.spd - p2.spd);
    var faster = Math.abs(p1.spd) > Math.abs(p2.spd) ? p1 : p2;
    var slower = faster === p1 ? p2 : p1;
    var h = "<h3>" + nameOf(k1) + " &amp; " + nameOf(k2) + "</h3>";

    h += "<div class='rows'>" +
      "<div><span>" + p1.en + " is at</span><b>" + SM.fmtPos(p1) + "</b></div>" +
      "<div><span>" + p2.en + " is at</span><b>" + SM.fmtPos(p2) + "</b></div>" +
      "<div><span>Gap on the dial</span><b>" + dial.toFixed(1) + "°</b></div>" +
      "<div><span>Real gap in the sky</span><b>" + (sky < 1 ? (sky * 60).toFixed(0) + " arc-min" : sky.toFixed(1) + "°") + "</b></div></div>";

    if (k1 === "rahu" && k2 === "ketu" || k1 === "ketu" && k2 === "rahu") {
      return h + "<p>These two can <b>never</b> meet. They're the two ends of the same line (where the Moon's path crosses the Sun's), locked exactly 180° apart forever. If you get told they're \"aspecting\" each other, that's the joke. They always are.</p>";
    }

    var V = window.VEDIC;
    if (V && V.friends[k1] !== undefined && V.friends[k2] !== undefined) {
      var fr1 = V.relation(k1, k2), fr2 = V.relation(k2, k1);
      var relTxt = fr1 === fr2 ? fr1 + "s" : (fr1 + " one way, " + fr2 + " the other (one-sided, common in this system)");
      h += "<p><b>Relationship:</b> in the tradition's friendship table these two are <b>" + relTxt + "</b>. That colours how any meeting between them gets read.</p>";
    }
    var isMoon = (k1 === "moon" || k2 === "moon");
    var meet = nextMeet(k1, k2, jd);
    if (meet) {
      var tg = trueGap(k1, k2, meet.jd);
      h += "<p><b>" + faster.en + "</b> is the faster one (" + Math.abs(faster.spd).toFixed(2) + "°/day vs " +
        Math.abs(slower.spd).toFixed(2) + "°/day)" +
        (dial > 0.5 ? ", closing at ~" + rel.toFixed(2) + "°/day. Next line-up: <b>" + jdToStr(meet.jd) + "</b>, passing " +
          (tg < 1 ? (tg * 60).toFixed(0) + " arc-min" : tg.toFixed(1) + "°") + " apart in the real sky." : ". They're basically sat on top of each other right now.") + "</p>";
    }

    if (isMoon) {
      h += "<p><b>How rare?</b> Not at all. The Moon laps the entire dial every 27 days, so it passes " +
        (k1 === "moon" ? p2.en : p1.en) + " <b>every month</b>. If someone's excited about a Moon line-up, the interesting part is <i>where</i> it happens (which sign/nakshatra) or an eclipse, not the meeting itself.</p>";
      return h;
    }

    var pr = R && R.pairs[[k1, k2].sort().join("-")];
    if (pr && pr.freq_yr) {
      var v, gp, retFor = null;
      /* rarity of the UPCOMING event's tightness (or current, if stacked now) */
      var evTight = meet ? trueGap(k1, k2, meet.jd) : sky;
      for (var i = R.thresh.length - 1; i >= 0; i--) {   /* tightest bucket it fits */
        if (evTight <= R.thresh[i] && pr.ret_yr[i]) { retFor = pr.ret_yr[i]; break; }
      }
      v = verdict(retFor || pr.freq_yr); gp = v[1];
      h += "<p><b>How rare?</b> These two line up about <b>every " + pr.freq_yr + " years</b>. ";
      if (retFor && retFor > pr.freq_yr * 1.4) {
        h += "Getting as tight as this pass (" + (evTight < 1 ? (evTight * 60).toFixed(0) + " arc-min" : evTight.toFixed(1) + "°") +
          ") happens roughly <b>once every " + retFor + " years</b>. About a <b>" + pct(retFor) + "% chance in any given year</b>.";
      } else {
        h += "That's a <b>" + pct(pr.freq_yr) + "% chance in any given year</b>.";
      }
      h += "</p><div class='pct'><span class='pct-num'>" + pct(retFor || pr.freq_yr) + "%</span>" +
        "<span class='pct-lab'>chance of a pass like this in any given year</span></div>" +
        "<div class='vline'>Rarity: <b>" + v[0] + "</b></div>" +
        "<div class='bar'><div class='pin' style='left:" + gp + "%'></div></div>" +
        "<div class='scale'><span>Everyday</span><span>Yearly</span><span>Decades</span><span>Century</span><span>Historic</span></div>";
      /* last / next from the 3000-yr scan's near-window events */
      if (pr.near && pr.near.length) {
        var now = jd, last = null, next = null;
        pr.near.forEach(function (e) { if (e[0] <= now) last = e; else if (!next) next = e; });
        h += "<p class='ln'>" +
          (last ? "Last met: <b>" + last[2] + "</b> (" + (last[1] < 1 ? (last[1] * 60).toFixed(0) + "′" : last[1].toFixed(1) + "°") + " apart)" : "") +
          (last && next ? " · " : "") +
          (next ? "Next: <b>" + next[2] + "</b> (" + (next[1] < 1 ? (next[1] * 60).toFixed(0) + "′" : next[1].toFixed(1) + "°") + ")" : "") +
          "</p>";
      }
      h += "<p class='src'>Odds from a 3,000-year Swiss Ephemeris scan (1–3000 CE), true sky separation.</p>";
    }
    return h;
  }

  /* rare event beyond the dial's ephemeris range: render from the stored scan
     record, not from live positions (which would be for the wrong instant) */
  function decodeFuturePair(ks, r) {
    var pr = R && R.pairs[[ks[0], ks[1]].sort().join("-")];
    var v = verdict(r.ret), gp = v[1];
    var endYr = new Date((SM.window.jd1 - 2440587.5) * 86400000).getUTCFullYear();
    var h = "<h3>" + nameOf(ks[0]) + " &amp; " + nameOf(ks[1]) + "</h3>";
    h += "<p><b>" + SM.bodyAt(ks[0]).en + "</b> and <b>" + SM.bodyAt(ks[1]).en + "</b> next line up on <b>" + r.date +
      "</b>, passing " + (r.sep < 1 ? (r.sep * 60).toFixed(0) + " arc-min" : r.sep.toFixed(1) + "°") + " apart in the real sky.</p>";
    h += "<p class='src'>That's past the range this version's dial can travel to (out to " + endYr +
      "), so these numbers come straight from the almanac scan, not a live position. Come back nearer the time and you'll be able to watch it on the dial.</p>";
    h += "<p><b>How rare?</b> A pass this tight comes round about <b>once every " + Math.round(r.ret) +
      " years</b>. About a <b>" + pct(r.ret) + "% chance in any given year</b>.</p>" +
      "<div class='pct'><span class='pct-num'>" + pct(r.ret) + "%</span>" +
      "<span class='pct-lab'>chance of a pass like this in any given year</span></div>" +
      "<div class='vline'>Rarity: <b>" + v[0] + "</b></div>" +
      "<div class='bar'><div class='pin' style='left:" + gp + "%'></div></div>" +
      "<div class='scale'><span>Everyday</span><span>Yearly</span><span>Decades</span><span>Century</span><span>Historic</span></div>";
    if (pr) h += "<p class='src'>These two line up about every " + pr.freq_yr + " years; this is one of the tighter passes. Odds from a 3,000-year Swiss Ephemeris scan, true sky separation.</p>";
    return h;
  }

  function decodeBody(k) {
    var p = SM.bodyAt(k);
    return "<h3>" + nameOf(k) + "</h3><p>" + SM.GLOSS[k] + "</p>" +
      "<div class='rows'><div><span>Right now</span><b>" + SM.fmtPos(p) + "</b></div>" +
      "<div><span>Star-slice</span><b>" + SM.nakOf(p.dlon) + "</b></div>" +
      "<div><span>Moving</span><b>" + (p.spd >= 0 ? "+" : "") + p.spd.toFixed(2) + "°/day" +
      (p.spd < 0 ? " ℞ (backwards)" : "") + "</b></div></div>" +
      "<p class='src'>Mention two names together (\"Kuja and Senasuru\") to get the line-up math.</p>";
  }

  var QUESTIONY = /(^|\s)(is|are|was|were|does|do|did|why|what|when|where|how|will|would|should|can|could|mean|means|meaning|feel|angry|good|bad|lucky|happen)\b|\?/;

  function skyLines(jd) {
    var lines = [];
    /* send EVERY body on the dial, incl. the outer/modern ones (Uranus, Neptune,
       Pluto, Chiron) — the brain used to lack their positions and would wrongly
       tell a tropical-mode user "Pluto isn't in your system" (tester 2026-07-08).
       They're tagged 'modern/outer' so the brain frames them per the active
       system, but their real numbers are always available. */
    var CLASSICAL = { sun: 1, moon: 1, mercury: 1, venus: 1, mars: 1, jupiter: 1, saturn: 1, rahu: 1, ketu: 1 };
    ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "rahu", "ketu", "uranus", "neptune", "pluto", "chiron"].forEach(function (k) {
      var p = SM.bodyAt(k, jd); if (!p) return;
      /* Sinhala name only in Lahiri mode — sending it in tropical/Western
         biased the brain toward the SL frame (audit 2026-07-08) */
      var nm = p.en + (SM.zmode() === "lahiri" ? " (" + p.si + ")" : "");
      lines.push(nm + ": " + SM.fmtPos(p).replace(/<[^>]*>/g, "") +
        ", nakshatra " + SM.nakOf(p.dlon) + " (in the selected system), " + (p.spd >= 0 ? "+" : "") + p.spd.toFixed(2) +
        "°/day" + (p.spd < 0 ? " RETROGRADE" : "") + (CLASSICAL[k] ? "" : " [modern/outer body]"));
    });
    return lines.join("\n");
  }
  function utc(jd) { return new Date((jd - 2440587.5) * 86400000).toUTCString(); }
  function panchLine(jd) {
    if (!window.PANCHANGA) return "";
    var su = SM.bodyAt("sun", jd), mo = SM.bodyAt("moon", jd);
    /* LITHA RULE (domain expert 2026-08-06): the almanac is ALWAYS sidereal, whatever
       the dial's selected system — feed RAW .lon (the data is Lahiri-native),
       never .dlon, so the brain's almanac matches the Today card and any
       printed litha. The chart layers elsewhere still follow the selection. */
    var p = window.PANCHANGA.compute(jd, su.lon, mo.lon);
    return "\nPANCHANGA (today's almanac, sidereal, the litha's frame regardless of the selected zodiac): " +
      p.vara.en + " (" + p.vara.si + "), " +
      p.tithi.paksha + " " + p.tithi.name + " (tithi " + p.tithi.num + "), star " +
      SM.nakOf(mo.lon).replace(/ p\d/, "") + ", yoga " + p.yoga +
      ", karana " + p.karana + (p.vishti ? " [Vishti/Bhadra, avoided for new starts]" : "") + ".";
  }
  /* the brain's ground truth. ALWAYS carries the real current sky; when the
     user has time-travelled the dial (scrub, play, or a rare-events feed tap
     does SM.setJD), the dial's sky rides along SEPARATELY and clearly labelled.
     Bug this fixes (tester report 2026-07-08): dial parked on Oct 2028 by a
     feed tap -> "what's the sky today?" answered with 2028's Libra stack. */
  function skySummary() {
    var zline = "ZODIAC SYSTEM: " + (SM.zmode() === "tropical"
      ? "TROPICAL throughout. Signs, nakshatras, navamsa, dignities and dasha are ALL computed tropical (the user picked this in the dial). Explain in the tropical frame. No mixed methods: do not say a layer is 'still sidereal'."
      : SM.zlabel() + " throughout. Signs, nakshatras, navamsa, dignities and dasha are ALL computed in this one system. Explain in that frame, no mixed methods.");
    var dialJD = SM.getJD();
    var realJD = Math.min(Math.max(SM.nowJD(), SM.window.jd0), SM.window.jd1);
    if (Math.abs(dialJD - realJD) <= 0.5) {
      return zline + "\nInstant: " + utc(realJD) + " (now; the dial matches)\n" + skyLines(realJD) + panchLine(realJD);
    }
    return zline +
      "\nREAL SKY NOW (" + utc(realJD) + "). Use this for anything about today, now, tonight, this week:\n" + skyLines(realJD) + panchLine(realJD) +
      "\n\nDIAL SKY: the user has TIME-TRAVELLED the dial to " + utc(dialJD) + " (scrub or a rare-events tap). Use ONLY for questions about what the dial is showing, and mention the dial's date when you do:\n" + skyLines(dialJD);
  }

  var escapeHtml = window.SMCore.esc;   /* shared: astro-core.js */

  /* The decode always looked identical top and tail: same "Right, so:" header,
     same source footnote, same "Working…" spinner. Tester flagged it as
     repetitive. Rotate all three, mate-voice intact, never the same one twice
     running. Relationship-neutral (the box also answers self-questions). */
  var OPENERS = [
    "Right, so:", "Okay, here's the deal:", "So, decoding this:",
    "Alright, plain version:", "Right then, here goes:", "Okay, real quick:",
    "Right, translating:", "Cards on the table:", "In plain English, then:",
    "So, straight up:", "Here's the shape of it:"
  ];
  var FOOTERS = [
    "Built from the knowledge base and the live sky on your screen.",
    "Pulled from the knowledge base and the sky you're looking at.",
    "Off the knowledge base and the real positions right now.",
    "Knowledge base plus the live sky on the dial. Nothing invented.",
    "Sourced from the knowledge base and the current sky.",
    "Straight from the knowledge base and the live positions."
  ];
  var LOADING = [
    ["Working…", "checking the sky + the knowledge base…"],
    ["Reading the sky…", "cross-checking the knowledge base…"],
    ["One sec…", "lining up the sky and the knowledge base…"],
    ["On it…", "checking the positions + the knowledge base…"],
    ["Hang on…", "reading the sky against the knowledge base…"]
  ];
  var _lastPick = {};
  function pick(arr, key) {
    var i = Math.floor(Math.random() * arr.length);
    if (arr.length > 1 && i === _lastPick[key]) i = (i + 1) % arr.length;
    _lastPick[key] = i;
    return arr[i];
  }

  function renderAnswer(text) {
    var h = escapeHtml(text).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    return "<h3>" + pick(OPENERS, "open") + "</h3><p>" + h.split(/\n\n+/).join("</p><p>").replace(/\n/g, "<br>") + "</p>" +
      "<p class='src'>" + pick(FOOTERS, "src") +
      " · <a href='#' class='ansFlag'>flag this answer</a></p>";
  }

  /* rarity stats for a pair, as plain text for the brain */
  function rarityContext(k1, k2) {
    if (k1 === "moon" || k2 === "moon") return "\nPAIR ODDS: the Moon laps the zodiac every 27.3 days, so Moon line-ups with anything are monthly, never rare.";
    var pr = R && R.pairs[[k1, k2].sort().join("-")];
    if (!pr || !pr.freq_yr) return "";
    var s = "\nPAIR ODDS (3000-yr Swiss Ephemeris scan, true sky separation): " + k1 + "-" + k2 +
      " conjunct ~every " + pr.freq_yr + " yr.";
    R.thresh.forEach(function (t, i) {
      if (pr.ret_yr[i]) s += " within " + t + "°: ~every " + pr.ret_yr[i] + " yr.";
    });
    if (pr.near && pr.near.length) {
      var now = SM.getJD(), last = null, next = null;
      pr.near.forEach(function (e) { if (e[0] <= now) last = e; else if (!next) next = e; });
      if (last) s += " Last: " + last[2] + " (" + last[1] + "° true gap).";
      if (next) s += " Next: " + next[2] + " (" + next[1] + "°).";
    }
    return s;
  }

  /* Starseeds: the visible daily budget for brain-asks (the only path that costs
     LLM tokens; name + pair decodes are free local maths). The SERVER is the real
     gate (per-IP daily cap in _util.rateLimit) and its response is authoritative;
     this mirror shows the count and spares a doomed round-trip once it's spent. */
  var SEED_CAP = 11;
  var _seedTamper = false;   /* set when the stored count was hand-edited above the cap */
  function seedDay() { return new Date().toISOString().slice(0, 10); }
  function seedState() {
    try {
      var raw = JSON.parse(localStorage.getItem("sm_seeds") || "null");
      if (raw && raw.day === seedDay() && typeof raw.left === "number") {
        if (raw.left > SEED_CAP) { _seedTamper = true; return { day: seedDay(), left: SEED_CAP }; }
        return { day: seedDay(), left: Math.max(0, raw.left) };   /* clamp on READ too, not just write */
      }
    } catch (e) {}
    return { day: seedDay(), left: SEED_CAP };
  }
  function seedLeft() { return seedState().left; }
  function seedSet(left, cap) {
    if (typeof cap === "number" && cap > 0) SEED_CAP = cap;
    left = Math.max(0, Math.min(SEED_CAP, left));
    try { localStorage.setItem("sm_seeds", JSON.stringify({ day: seedDay(), left: left })); } catch (e) {}
    seedRender(left);
  }
  /* Easter egg. The client meter can be wiped or hand-edited (clear localStorage,
     devtools), but the SERVER counts per-IP and does NOT reset when the client
     does. So two tells give a cheater away: (a) the stored count was edited above
     the cap, or (b) the server returns the daily-limit 429 while our mirror still
     showed seeds left. Either way, wink. Tracked (seeds_cheat) so the owner can see
     how many try. Kept deliberately vague on HOW it's counted (no free bypass tips). */
  function seedCheat(out) {
    window.smTrack && smTrack("seeds_cheat");
    seedSet(0);
    out.innerHTML = "<h3>The stars are counting</h3><p>You wouldn't be trying to cheat the stars, would you? Wiping your Starseeds doesn't fool the sky. It keeps its own tally, and it doesn't reset just because you did. They grow back on their own overnight. The instant name and pair decodes stay free, always.</p>";
  }
  function seedRender(left) {
    var el = document.getElementById("seeds");
    if (!el) return;
    if (left <= 0) {
      el.className = "seeds out";
      el.innerHTML = "<b>Out of Starseeds.</b> They grow back overnight. Name and pair decodes stay free.";
    } else if (left === SEED_CAP && SEED_CAP === 11) {
      /* full allowance + the cap is 11: own the number (11 = the star people's
         number in the lore the app decodes; the nod only makes sense at exactly 11) */
      el.className = "seeds";
      el.innerHTML = "<b>11</b> Starseeds today, the star people's number. " +
        "<span class='seed-why'>each ask spends one, we're made of matter, not money</span>";
    } else {
      el.className = "seeds";
      el.innerHTML = "<b>" + left + "</b> Starseed" + (left === 1 ? "" : "s") + " left today. " +
        "<span class='seed-why'>each ask spends one, we're made of matter, not money</span>";
    }
  }

  var hist = []; /* [{role, content}...] last few exchanges */
  var CHAT_OK = location.protocol === "https:" && !/^(localhost|127\.|\[::1\]$)/.test(location.hostname);   /* deployed site only: a local preview has no server bit */
  /* in-flight guard (audit 2026-07-09): without it, rapid submits spent multiple
     Starseeds and a SLOWER older response could overwrite the newer answer + history.
     One ask at a time; a sequence token makes stale responses drop themselves. */
  var askSeq = 0, askBusy = false;
  function askBrain(text, out, extraCtx) {
    if (!CHAT_OK) {
      out.innerHTML = "<h3>That needs the full brain</h3><p>Free-text questions run on the live site (it has the server bit). This local preview only does the built-in decodes: planet and sign names.</p>";
      return;
    }
    if (askBusy) return;   /* the current ask still owns the sheet; Decode re-enables when it lands */
    var left = seedLeft();   /* runs seedState, which may flag a hand-edited store */
    if (_seedTamper) { _seedTamper = false; seedCheat(out); return; }
    if (left <= 0) {
      window.smTrack && smTrack("seeds_blocked");
      out.innerHTML = "<h3>Out of Starseeds</h3><p>That's today's asks spent. They grow back overnight. The instant name and pair decodes still work, those cost nothing.</p>";
      return;
    }
    var seq = ++askSeq;
    askBusy = true;
    var goBtn = document.getElementById("go"); if (goBtn) goBtn.disabled = true;
    var settle = function () {
      if (seq !== askSeq) return false;   /* a newer ask took over; this response is stale */
      askBusy = false; if (goBtn) goBtn.disabled = false;
      return true;
    };
    var ld = pick(LOADING, "load");
    out.innerHTML = "<h3>" + ld[0] + "</h3><p>" + ld[1] + "</p>";
    fetch("/api/starmath/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ q: text, sky: skySummary() + (extraCtx || ""), hist: hist.slice(-6) })
    }).then(function (r) { var st = r.status; return r.json().then(function (d) { d._status = st; return d; }); }).then(function (d) {
      if (!settle()) return;
      /* the user may have opened a person's chart while this was in flight; the
         bookkeeping (seeds, history) is still real, but don't paint over their chart */
      var canPaint = out.dataset.owner === "decoder";
      if (d.answer) {
        window.smTrack && smTrack("brain_ok");
        if (canPaint) out.innerHTML = renderAnswer(d.answer);
        if (d.seeds && typeof d.seeds.left === "number") seedSet(d.seeds.left, d.seeds.cap);
        hist.push({ role: "user", content: text }, { role: "assistant", content: d.answer });
        if (hist.length > 10) hist = hist.slice(-10);
      } else if (d._status === 429 && /daily limit/i.test(d.error || "")) {
        if (seedLeft() > 0) {
          seedCheat(out);   /* our mirror said seeds remained but the server (per-IP) says spent: storage was wiped */
        } else {
          window.smTrack && smTrack("seeds_out");
          seedSet(0);
          out.innerHTML = "<h3>Out of Starseeds</h3><p>That was the last of today's asks. They grow back overnight. Name and pair decodes stay free.</p>";
        }
      } else {
        window.smTrack && smTrack("brain_err");
        out.innerHTML = "<h3>Hit a snag</h3><p>The brain didn't answer (" + escapeHtml(d.error || "unknown") + "). Try again in a moment.</p>";
      }
    }).catch(function (e) {
      if (!settle()) return;
      out.innerHTML = "<h3>Hit a snag</h3><p>Couldn't reach the brain: " + escapeHtml(String(e)) + "</p>";
    });
  }

  function decode(text, out) {
    var t = " " + text.toLowerCase() + " ";
    var found = [];
    Object.keys(ALIASES).forEach(function (k) {
      var best = -1;
      ALIASES[k].forEach(function (a) {
        var ix = t.indexOf(a);
        if (ix >= 0 && (best < 0 || ix < best)) best = ix;
      });
      if (best >= 0) found.push({ k: k, ix: best });
    });
    found.sort(function (a, b) { return a.ix - b.ix; });
    var wordCount = text.split(/\s+/).length;
    var questiony = QUESTIONY.test(t);

    /* two names + not phrased as a question → the free computed line-up card */
    if (found.length >= 2 && !questiony) {
      SM.select({ type: "pair", keys: [found[0].k, found[1].k] });
      window.smTrack && smTrack("decode_pair");
      return decodePair(found[0].k, found[1].k);
    }
    /* basically just a name → the computed info card */
    if (found.length === 1 && wordCount <= 3 && !questiony) {
      SM.select({ type: "body", key: found[0].k });
      return decodeBody(found[0].k);
    }
    if (found.length === 0 && !questiony) {
      for (var alias in SIGN_ALIASES) {
        if (t.indexOf(alias) >= 0 && wordCount <= 3) {
          var ix = SIGN_ALIASES[alias], s = SM.SIGNS[ix];
          SM.select({ type: "sign", ix: ix });
          return "<h3>" + s.en + " <span class='si'>(" + s.si + ")</span></h3>" +
            "<p>One of the 12 signs. The 30° wedge from " + ix * 30 + "° to " + (ix + 1) * 30 +
            "° on the dial in the system you've picked (highlighted on the map). When they say a planet is \"in " + s.si +
            "\", they mean it's inside that wedge right now.</p>";
        }
      }
    }
    /* anything else — an actual question — goes to the brain */
    var extra = "";
    if (found.length >= 2) {
      SM.select({ type: "pair", keys: [found[0].k, found[1].k] });
      extra = rarityContext(found[0].k, found[1].k);
    } else if (found.length === 1) SM.select({ type: "body", key: found[0].k });
    if (window.personContext) extra += window.personContext(text);
    askBrain(text, out, extra);
    return null;
  }

  var input = document.getElementById("q"), out = document.getElementById("decodeOut");
  /* Play genAI-content policy: users must be able to report an AI answer
     without leaving the app. Every brain answer's footer carries a "flag this
     answer" link -> the feedback box, whose app-state snapshot already carries
     the last Q&A, so a flag arrives WITH the exact answer it's about. */
  out.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest(".ansFlag");
    if (!a) return;
    ev.preventDefault();
    if (window.SMFeedback) SMFeedback.open();
    var ta = document.getElementById("fbText");
    if (ta && !ta.value) ta.value = "Flagging this answer: ";
    window.smTrack && smTrack("answer_flag");
  });
  seedRender(seedLeft());   /* show the day's remaining Starseeds on load */
  /* every sheet gets a close button, whatever fills it */
  new MutationObserver(function () {
    if (out.firstChild && !out.querySelector(".sheet-x")) {
      out.insertAdjacentHTML("afterbegin", "<button class='sheet-x' aria-label='close'>\u2715</button>");
    }
  }).observe(out, { childList: true });
  out.addEventListener("click", function (ev) {
    if (ev.target.classList && ev.target.classList.contains("sheet-x")) out.classList.remove("show");
  });
  function run() {
    var text = input.value.trim();
    if (!text) return;
    out.dataset.owner = "decoder";   /* the sheet is ours now; a zodiac switch won't repaint a stale chart over it */
    var html = decode(text, out);
    if (html !== null) out.innerHTML = html;
    if (window.closeTray) window.closeTray();
    out.classList.add("show");
  }
  document.getElementById("go").addEventListener("click", run);
  /* the one deliberate cross-module interface: sky-today's "explain today"
     button (and anything else) asks the brain through here, not by poking DOM */
  window.SMDecode = { ask: function (text) { input.value = text; run(); },
    skyForTest: skySummary,     /* read-only: lets the smoke assert the dual-sky contract */
    seedsForTest: { set: seedSet, left: seedLeft, tampered: function () { return _seedTamper; }, cheat: seedCheat } };   /* lets the smoke drive the Starseeds meter + cheat catch */
  /* feedback state snapshot: everything needed to reproduce what the user was
     seeing. No saved charts — only what's already on screen. */
  /* includeChat=true: the user chose to send this (feedback), so their last Q&A
     helps us reproduce. includeChat=false: an AUTOMATIC report (error beacon) the
     user did not opt into — omit their chat text (audit 2026-07-08 privacy). */
  window.SMState = function (includeChat) {
    if (includeChat === undefined) includeChat = true;
    try {
      var last = hist.slice(-2);
      var st = {
        url: location.pathname + location.search,
        v: (function () { var m = (document.querySelector("script[src*='app.js']") || {}).src; return m && m.indexOf("v=") > 0 ? m.split("v=")[1] : "dev"; })(),
        zodiac: SM.zmode(),
        /* the frozen dial label reads "Birth chart · <name>" — strip the NAME so the
           automatic error beacon can never carry who the chart belongs to (audit
           2026-07-10 P1). "Birth chart" alone still tells us the view mode. */
        dial: (document.getElementById("dateRead").textContent || "").replace(/^Birth chart.*$/, "Birth chart"),
        dialJD: +SM.getJD().toFixed(2),
        nowJD: +SM.nowJD().toFixed(2),
        timeTravelled: Math.abs(SM.getJD() - SM.nowJD()) > 0.5,
        lastQ: includeChat && last.length ? String((last.filter(function (m) { return m.role === "user"; }).pop() || {}).content || "").slice(0, 400) : "",
        lastA: includeChat && last.length ? String((last.filter(function (m) { return m.role === "assistant"; }).pop() || {}).content || "").slice(0, 600) : "",
        sheetOpen: document.getElementById("decodeOut").classList.contains("show") || document.getElementById("tray").classList.contains("show"),
        errors: window.SMErrors || [],
        viewport: innerWidth + "x" + innerHeight + "@" + (devicePixelRatio || 1)
      };
      return JSON.stringify(st).slice(0, 4000);
    } catch (e) { return "state-capture-failed: " + String(e).slice(0, 100); }
  };
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); run(); }
  });

  /* Starter questions. Metrics 2026-07-11: 50 visits produced 3 brain asks — the
     glossary and dial (tappable things) get used, the empty text box doesn't. One
     tap drops a real question in and lights Decode; the user still presses it
     themselves, so the Starseed spend stays deliberate. Row dies for the session
     the moment they type or ask anything of their own. */
  (function starters() {
    var el = document.getElementById("askStarters"); if (!el) return;
    var POOL = [
      "What's the Moon up to today?",
      "Is Mercury retrograde actually a thing?",
      "What's a Saturn return and should I be worried?",
      "My aunty says Kuja is strong in my chart. Good or bad?",
      "What's the difference between my star sign and my nakshatra?",
      "Anything big happening in the sky this week?",
      "Why do Sri Lankan readings care so much about the Moon?",
      "What does \"Saturn is in your 7th house\" actually mean?"
    ];
    var picks = [], bag = POOL.slice();
    while (picks.length < 3 && bag.length) picks.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
    el.innerHTML = "<span class='ap-lab'>Try one</span>" + picks.map(function (t) {
      return "<button type='button' class='chip st-chip'>" + t.replace(/"/g, "&quot;").replace(/</g, "&lt;") + "</button>";
    }).join("");
    function kill() { el.innerHTML = ""; }
    el.addEventListener("click", function (ev) {
      var b = ev.target.closest(".st-chip"); if (!b) return;
      input.value = b.textContent;
      kill();
      input.focus();
      var go = document.getElementById("go");
      if (go) { go.classList.add("nudge"); setTimeout(function () { go.classList.remove("nudge"); }, 2400); }
      window.smTrack && smTrack("ask_starter");
    });
    input.addEventListener("input", function () { if (input.value.trim()) kill(); });
    /* programmatic asks (sky-today's "explain today", me-today) skip the input
       event — any content landing in the sheet means they've moved past starters */
    new MutationObserver(function () { if (out.firstChild) kill(); }).observe(out, { childList: true });
  })();



  /* ---- Approaching & rare feed: future events ranked by tightness-rarity ---- */
  (function buildFeed() {
    var el = document.getElementById("feed");
    if (!el || !R) return;
    var now = SM.nowJD(), rows = [];
    Object.keys(R.pairs).forEach(function (pk) {
      var pr = R.pairs[pk];
      if (!pr.near) return;
      pr.near.forEach(function (e) {
        if (e[0] <= now || e[0] > SM.window.jd1 + 4000) return;   /* future, within ~a decade+ */
        var ret = pr.freq_yr;
        for (var i = R.thresh.length - 1; i >= 0; i--) {
          if (e[1] <= R.thresh[i] && pr.ret_yr[i]) { ret = pr.ret_yr[i]; break; }
        }
        rows.push({ pk: pk, jd: e[0], sep: e[1], date: e[2], ret: ret });
      });
    });
    rows.sort(function (a, b) { return b.ret - a.ret || a.jd - b.jd; });
    rows = rows.slice(0, 10);
    el.innerHTML = rows.map(function (r, i) {
      var ks = r.pk.split("-");
      var n1 = SM.bodyAt(ks[0]), n2 = SM.bodyAt(ks[1]);
      return "<div class='fev' data-i='" + i + "'>" +
        "<div><div class='fp'>" + n1.en + " × " + n2.en +
        " <span class='si'>(" + n1.si + "–" + n2.si + ")</span></div>" +
        "<div class='fg'>passing " + (r.sep < 1 ? (r.sep * 60).toFixed(0) + "′ apart" : r.sep.toFixed(1) + "° apart") +
        " · this tight ~every " + r.ret + " yr</div></div>" +
        "<div style='text-align:right'><div class='fd'>" + r.date + "</div>" +
        "<div class='fr'>1-in-" + Math.round(r.ret) + " yr</div></div></div>";
    }).join("") || "<p class='hint'>nothing notable in the window</p>";
    el.addEventListener("click", function (ev) {
      var row = ev.target.closest(".fev"); if (!row) return;
      var r = rows[+row.getAttribute("data-i")];
      var ks = r.pk.split("-");
      out.dataset.owner = "decoder";
      if (r.jd <= SM.window.jd1) {
        SM.setJD(r.jd);                              /* travel the dial to the event */
        SM.select({ type: "pair", keys: ks });
        out.innerHTML = decodePair(ks[0], ks[1]);    /* now computed AT the event */
      } else {
        out.innerHTML = decodeFuturePair(ks, r);     /* beyond the dial's range: stored record */
      }
      document.getElementById("map").scrollIntoView({ behavior: "smooth", block: "start" });
      if (window.closeTray) window.closeTray();
      out.classList.add("show");
    });
  })();
})();
