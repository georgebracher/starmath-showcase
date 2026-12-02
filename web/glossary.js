/* Star Math — tap-to-define glossary. The whole app is "mansplained", so the bare
   jargon in the chart/today cards (nakshatra names, Dasha, Rahu, midheaven, …) gets a
   dotted underline and, on tap, a small popover at the word with a plain-English gloss.
   Auto-wraps known terms in the cards it watches (no per-render-site edits); first
   occurrence per card only, so it hints without turning the text into a minefield. */
(function () {
  "use strict";
  var esc = (window.SMCore && window.SMCore.esc) || function (s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  };

  /* key -> { t: display term, si: optional Sinhala/alt tag, d: plain-English gloss } */
  var G = {
    "nakshatra": { t: "Nakshatra (birth star)", si: "nekatha", d: "The Moon's 13°20′ slice of sky. There are 27, and the one the Moon sat in when you were born is your 'birth star'." },
    "dasha": { t: "Dasha", si: "Vimshottari", d: "The tradition's timeline. Life runs in planet-ruled chapters (mahadasha) with sub-chapters (antardasha), all clocked off your birth Moon." },
    "rahu": { t: "Rahu", si: "north node", d: "The Moon's north node, a shadow point, not a real planet. Read as hunger, obsession, the thing you keep chasing." },
    "ketu": { t: "Ketu", si: "south node", d: "The Moon's south node, Rahu's opposite. Read as letting go, detachment, the stuff you're done with." },
    "midheaven": { t: "Midheaven (MC)", d: "The top of the chart. Career, reputation, what you're known for out in the world." },
    "ascendant": { t: "Ascendant (rising)", si: "lagna", d: "The sign climbing over the horizon at your birth. Your front door, how you meet the world." },
    "descendant": { t: "Descendant", d: "Opposite the rising point. The 'other' in the chart: partners and who you're drawn to." },
    "navamsa": { t: "Navamsa (D9)", d: "A zoomed-in second chart built from each sign's ninths. Used for depth, marriage and the soul's direction." },
    "avastha": { t: "Avastha", d: "A planet's life stage, from infant to old to dead. How much oomph it can actually put to use." },
    "gandanta": { t: "Gandanta", d: "A raw knot where water meets fire between signs. A karmic sore spot." },
    "graha": { t: "Graha", d: "A 'planet' in the Vedic sense. The nine grahas are the Sun, Moon, the five visible planets, plus Rahu and Ketu." },
    "porondam": { t: "Porondam", d: "The Sri Lankan marriage-match test: ten agreements checked between two birth charts." },
    "tithi": { t: "Tithi", d: "The lunar day, one of 30 across the Moon's cycle from new to full and back." },
    "yoga": { t: "Yoga (almanac)", d: "A combined Sun-and-Moon angle, one of 27, part of the daily almanac. Not the exercise kind." },
    "karana": { t: "Karana", d: "Half a tithi, one of 11. The finest slice of the daily almanac." },
    "panchanga": { t: "Panchanga", si: "litha", d: "The 'five limbs' almanac the litha lists each day: weekday, tithi, star, yoga, karana." },
    "ayanamsa": { t: "Ayanamsa", d: "The ~24° gap between the star-based (sidereal) and season-based (tropical) zodiacs." },
    "sidereal": { t: "Sidereal", d: "A zodiac pinned to the actual stars. The Sri Lankan / Jyotisha default." },
    "tropical": { t: "Tropical", d: "A zodiac pinned to the seasons (the equinox). The Western default." },
    "retrograde": { t: "Retrograde (℞)", d: "A planet that looks like it's going backwards from Earth. Read as revisiting, redoing, slowing down." },
    "conjunct": { t: "Conjunct", d: "Two planets sitting on the same spot, their energies fused." },
    "aspect": { t: "Aspect", d: "An angle between two planets (like 90° or 120°) the tradition reads as a relationship between them." },
    "orb": { t: "Orb", d: "How far an aspect is from exact. The tighter the orb, the harder it lands." },
    "karaka": { t: "Karaka", d: "A significator: the planet that 'stands for' something (Venus for love, Saturn for discipline)." },
    "house": { t: "House", d: "One of the 12 slices the chart is cut into, each a life area: self, money, home, career and so on." }
  };
  var ALIAS = {
    /* NOTE: "birth star" is deliberately NOT an alias — it's the label; we want the
       VALUE next to it (the nakshatra NAME, e.g. U.Phalguni) to get the underline. */
    "mahadasha": "dasha", "antardasha": "dasha", "vimshottari": "dasha", "dasa": "dasha", "sub-period": "dasha",
    "rising": "ascendant", "lagna": "ascendant",
    "d9": "navamsa", "navagraha": "graha", "grahas": "graha", "conjunction": "conjunct",
    "retro": "retrograde", "karakas": "karaka", "chara karaka": "karaka", "chara karakas": "karaka",
    "houses": "house", "lahiri": "sidereal"
  };
  var NAK = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "P.Phalguni", "U.Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "P.Ashadha", "U.Ashadha", "Shravana", "Dhanishtha", "Shatabhisha", "P.Bhadrapada", "U.Bhadrapada", "Revati"];
  NAK.forEach(function (n) { ALIAS[n.toLowerCase()] = "nakshatra"; });

  var KEY = {};
  Object.keys(G).forEach(function (k) { KEY[k] = k; });
  Object.keys(ALIAS).forEach(function (a) { KEY[a] = ALIAS[a]; });
  var terms = Object.keys(KEY).sort(function (a, b) { return b.length - a.length; });   /* longest first */
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  var RE = new RegExp("(^|[^A-Za-z0-9])(" + terms.map(escRe).join("|") + ")(?![A-Za-z0-9])", "gi");

  /* wrap the first occurrence of each known term in a text node with a .gloss span */
  function wrap(node, seen) {
    var text = node.nodeValue, m, last = 0, frag = null;
    RE.lastIndex = 0;
    while ((m = RE.exec(text))) {
      var key = KEY[m[2].toLowerCase()];
      if (!key || seen[key]) continue;
      seen[key] = 1;
      frag = frag || document.createDocumentFragment();
      frag.appendChild(document.createTextNode(text.slice(last, m.index) + m[1]));
      var span = document.createElement("span");
      span.className = "gloss"; span.setAttribute("data-g", key); span.textContent = m[2];
      frag.appendChild(span);
      last = m.index + m[0].length;
    }
    if (frag) { frag.appendChild(document.createTextNode(text.slice(last))); node.parentNode.replaceChild(frag, node); }
  }
  function apply(root) {
    if (!root) return;
    var seen = {};
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !/[A-Za-z]/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        for (var p = n.parentNode; p && p !== root && p.nodeType === 1; p = p.parentNode) {
          var tag = p.tagName, cl = "" + (p.className || "");
          if (tag === "BUTTON" || tag === "A" || tag === "SCRIPT" || tag === "STYLE") return NodeFilter.FILTER_REJECT;
          if (cl.indexOf("gloss") >= 0 || cl.indexOf("sheet-x") >= 0) return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n; while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) { wrap(node, seen); });
  }

  /* ---- popover at the word ---- */
  var pop = null;
  function closePop() {
    if (pop) { pop.remove(); pop = null; }
    document.removeEventListener("scroll", closePop, true);
    window.removeEventListener("resize", closePop);
  }
  function place(el, anchor) {
    var r = anchor.getBoundingClientRect(), pw = el.offsetWidth, ph = el.offsetHeight;
    var vw = window.innerWidth, vh = window.innerHeight, gap = 6, edge = 8;
    var left = Math.max(edge, Math.min(r.left, vw - pw - edge));
    var top = r.bottom + gap;
    if (top + ph > vh - edge) top = r.top - ph - gap;   /* flip above if no room below */
    if (top < edge) top = edge;
    el.style.left = Math.round(left) + "px";
    el.style.top = Math.round(top) + "px";
  }
  function showPop(anchor, key) {
    var g = G[key]; if (!g) return;
    closePop();
    pop = document.createElement("div");
    pop.className = "gloss-pop";
    pop.innerHTML = "<b>" + esc(g.t) + "</b>" + (g.si ? " <span class='gp-si'>" + esc(g.si) + "</span>" : "") +
      "<span class='gp-d'>" + esc(g.d) + "</span>";
    document.body.appendChild(pop);
    place(pop, anchor);
    window.smTrack && smTrack("gloss_open");
    /* arm scroll-to-close AFTER a grace period, so the card's own opening
       scroll-into-view momentum doesn't slam the popover shut the instant it opens. */
    setTimeout(function () {
      if (!pop) return;
      document.addEventListener("scroll", closePop, true);   /* capture: a deliberate sheet scroll closes it */
      window.addEventListener("resize", closePop);
    }, 260);
  }
  /* capture phase so a gloss tap wins over the sheet's own tap-away / row handlers */
  document.addEventListener("click", function (e) {
    var g = e.target.closest && e.target.closest(".gloss");
    if (g) { e.stopPropagation(); showPop(g, g.getAttribute("data-g")); return; }
    if (pop && !(e.target.closest && e.target.closest(".gloss-pop"))) closePop();
  }, true);

  /* auto-apply to the cards where bare jargon shows up; MutationObserver so every
     re-render (chart, today, greeting, zodiac switch) gets glossed. Disconnect during
     our own wrapping so it can't loop. */
  function watch(id) {
    var el = document.getElementById(id); if (!el) return;
    var obs = new MutationObserver(function () {
      obs.disconnect();
      try { apply(el); } catch (e) {}
      obs.observe(el, { childList: true, subtree: true });
    });
    apply(el);
    obs.observe(el, { childList: true, subtree: true });
  }
  ["decodeOut", "today", "meToday"].forEach(watch);

  window.SMGloss = { apply: apply, terms: G };   /* apply exposed for tests */
})();
