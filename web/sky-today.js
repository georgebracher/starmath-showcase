/* Star Math — today's sky card + sky diary (moon phase, retro/ingress/eclipse
   calendar). Split out of decoder.js 2026-07-07 (audit: accretion). Talks to
   the decoder only through window.SMDecode.ask. */
(function () {
  "use strict";
  var SM = window.SM;
  if (!SM) return;
  var jdToStr = window.SMCore.jdToStr;

  /* Moon phase from the Sun–Moon elongation (frame-independent) */
  function moonPhase(jd) {
    var sun = SM.bodyAt("sun", jd), moon = SM.bodyAt("moon", jd);
    var el = ((moon.lon - sun.lon) % 360 + 360) % 360;      /* 0 new, 180 full */
    var lit = Math.round((1 - Math.cos(el * Math.PI / 180)) / 2 * 100);
    var name = el < 22.5 || el >= 337.5 ? "new" : el < 67.5 ? "waxing crescent" :
      el < 112.5 ? "first quarter" : el < 157.5 ? "waxing gibbous" : el < 202.5 ? "full" :
      el < 247.5 ? "waning gibbous" : el < 292.5 ? "last quarter" : "waning crescent";
    return { name: name, lit: lit };
  }
  function nextPhase(jd) {   /* next new + full over the coming lunation */
    var prev = null, res = {};
    for (var d = 0.25; d <= 32; d += 0.25) {
      var s = SM.bodyAt("sun", jd + d), m = SM.bodyAt("moon", jd + d);
      var el = ((m.lon - s.lon) % 360 + 360) % 360;
      if (prev != null) {
        if (prev < 180 && el >= 180 && !res.full) res.full = jd + d;
        if (prev > 300 && el < 60 && !res.newm) res.newm = jd + d;
      }
      prev = el;
      if (res.full && res.newm) break;
    }
    return res;
  }

  function angDiff(a, b) { var d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); }
  /* upcoming sky events over ~120 days: retrograde stations, sign ingresses,
     eclipses (new/full moon near a node). Date-sorted. */
  /* in the tropical frame ALL bodies count (the brain + dial already say so); the
     classical sidereal card keeps the traditional set (audit 2026-07-09: Pluto is
     retrograde half the year and the tropical Today card was claiming "no retrograde
     excuses" while the brain disagreed). */
  function outers() { return SM.zmode && SM.zmode() === "tropical" ? ["uranus", "neptune", "pluto"] : []; }
  function skyCalendar() {
    var jd0 = SM.nowJD(), ev = [], S = SM.SIGNS, span = 120;
    ["mercury", "venus", "mars", "jupiter", "saturn"].concat(outers()).forEach(function (k) {
      var prev = null;
      for (var d = 0; d <= span; d++) {
        var b = SM.bodyAt(k, jd0 + d); if (!b) break;
        if (prev != null) {
          if (prev >= 0 && b.spd < 0) ev.push({ jd: jd0 + d, txt: b.en + " turns retrograde" });
          else if (prev < 0 && b.spd >= 0) ev.push({ jd: jd0 + d, txt: b.en + " turns direct" });
        }
        prev = b.spd;
      }
    });
    ["sun", "mars", "jupiter", "saturn", "rahu"].forEach(function (k) {
      var ps = null;
      for (var d = 0; d <= span; d++) {
        var b = SM.bodyAt(k, jd0 + d); if (!b) break;
        var sg = Math.floor((((b.dlon % 360) + 360) % 360) / 30);
        if (ps != null && sg !== ps) ev.push({ jd: jd0 + d, txt: b.en + " enters " + S[sg].en });
        ps = sg;
      }
    });
    /* Eclipses by REAL geometry, not "near a node". An eclipse happens only when
       the Moon's ecliptic LATITUDE at the exact syzygy is inside the limits
       (the old node-within-15° test over-counted — most such new moons pass
       above or below the Sun with no eclipse). We have Moon latitude now, so:
       find each new/full moon precisely, then gate on |lat| at that instant.
       Limits: solar ~1.5° (a partial is visible somewhere on Earth), lunar
       ~1.0° (umbral — the ones you can actually watch). */
    function moonLat(jd) { return Math.abs(SM.latAt("moon", jd)); }
    function refineSyzygy(t0, t1, target) {   /* bisect elongation to target (0 new / 180 full) */
      var g = function (t) {
        var m = SM.bodyAt("moon", t), s = SM.bodyAt("sun", t);
        return ((m.dlon - s.dlon - target) % 360 + 540) % 360 - 180;   /* signed, [-180,180) */
      };
      var a = t0, b = t1, ga = g(a);
      for (var k = 0; k < 26; k++) { var mid = (a + b) / 2, gm = g(mid); if ((ga < 0) !== (gm < 0)) b = mid; else { a = mid; ga = gm; } }
      return (a + b) / 2;
    }
    var pel = null;
    for (var d = 0; d <= span; d += 0.5) {
      var moon = SM.bodyAt("moon", jd0 + d), sun = SM.bodyAt("sun", jd0 + d);
      var el = ((moon.dlon - sun.dlon) % 360 + 360) % 360;
      if (pel != null) {
        if (pel > 300 && el < 60) {                                    /* a new moon just happened */
          var jn = refineSyzygy(jd0 + d - 0.5, jd0 + d, 0);
          /* kind (total/annular/partial) needs the Moon's distance too, so we
             don't claim it — just that an eclipse occurs, which the latitude
             gate gets right (validated vs the 2026 canon) */
          if (moonLat(jn) <= 1.5) ev.push({ jd: jn, txt: "Solar eclipse" });
        }
        if (pel < 180 && el >= 180) {                                  /* a full moon just happened */
          var jf = refineSyzygy(jd0 + d - 0.5, jd0 + d, 180);
          if (moonLat(jf) <= 1.0) ev.push({ jd: jf, txt: "Lunar eclipse" });
        }
      }
      pel = el;
    }
    ev.sort(function (a, b) { return a.jd - b.jd; });
    return ev;
  }
  function renderCalendar() {
    var el = document.getElementById("cal"); if (!el) return;
    var ev = skyCalendar().slice(0, 10);
    if (!ev.length) { el.innerHTML = "<p class='src'>Nothing notable in the next few months. A steady sky.</p>"; return; }
    var h = "";
    ev.forEach(function (e, i) {
      h += "<div class='cal-ev' data-i='" + i + "' style='display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-top:1px solid var(--line);font-size:13.5px'>" +
        "<span>" + e.txt + "</span><b style='font-family:var(--mono);white-space:nowrap;color:var(--muted)'>" + jdToStr(e.jd) + "</b></div>";
    });
    el.innerHTML = h;
    /* tap a diary line to spin the dial to that event (like the rare-events feed).
       Tester tapped these expecting something and got nothing (2026-07-08).
       onclick (not addEventListener) so re-renders don't stack handlers. */
    el.onclick = function (evt) {
      var row = evt.target.closest(".cal-ev"); if (!row) return;
      var e = ev[+row.getAttribute("data-i")]; if (!e) return;
      SM.setJD(Math.min(Math.max(e.jd, SM.window.jd0), SM.window.jd1));
      var map = document.getElementById("map"); if (map) map.scrollIntoView({ behavior: "smooth", block: "start" });
      if (window.closeTray) window.closeTray();
      window.smTrack && smTrack("diary_tap");
    };
  }

  function renderToday() {
    var el = document.getElementById("today");
    if (!el) return;
    var now = SM.nowJD();
    if (now < SM.window.jd0 || now > SM.window.jd1) {
      var lo = new Date((SM.window.jd0 - 2440587.5) * 86400000).getUTCFullYear();
      var hi = new Date((SM.window.jd1 - 2440587.5) * 86400000).getUTCFullYear();
      el.innerHTML = "<p><b>Off the map.</b> Your device thinks it's " + new Date().toDateString() +
        ", which is outside the dates this version carries (" + lo + " to " + hi +
        "). Rather than show you the wrong sky, it's telling you: check the clock on your device, or grab the next update.</p>";
      return;
    }
    /* the card follows the DIAL's date (sprint T0): jump/scrub the dial and the
       words below describe that day, not a hardcoded now. On now = old copy. */
    var jd = SM.getJD ? Math.min(Math.max(SM.getJD(), SM.window.jd0), SM.window.jd1) : now;
    var offNow = Math.abs(jd - now) > 0.5, dayWord = offNow ? "that day" : "today";
    var st = [];
    ["sun","moon","mercury","venus","mars","jupiter","saturn","rahu","ketu","chiron"].concat(outers()).forEach(function (k) {
      var b = SM.bodyAt(k, jd); if (b) st.push(b);
    });
    var moon = st[1];
    /* the mood: pick the most characterful thing the sky is doing right now */
    var MOOD = {
      saturn: "Big Daddy Saturn's retrograde. The taskmaster's gone back to re-mark your homework, so brace for a lot of 'not yet'.",
      mars: "Mars is retrograde. The fighter's swinging backwards, so drive stalls and old grudges dig their way up.",
      mercury: "Mercury's retrograde. The messenger's tripping over its laces, so re-read the text before you send it.",
      jupiter: "Jupiter's retrograde. The luck planet's gone quiet to check the books, so growth turns inward for a bit.",
      venus: "Venus is retrograde. Love and money go back over old ground, so don't be shocked if an ex resurfaces.",
      pluto: "Pluto's retrograde. The power planet's digging where you'd rather not look.",
      uranus: "Uranus is retrograde. The troublemaker's rattling things loose from the inside.",
      neptune: "Neptune's retrograde. The fog machine's flickering, so things get a touch clearer than usual."
    };
    var moodOrder = ["saturn", "mars", "mercury", "jupiter", "venus", "pluto", "uranus", "neptune"], mood = "";
    for (var mi = 0; mi < moodOrder.length && !mood; mi++) {
      var mb = st.filter(function (x) { return x.key === moodOrder[mi]; })[0];
      if (mb && mb.spd < 0) mood = MOOD[moodOrder[mi]];
    }
    if (!mood) mood = "Calm sky " + dayWord + ". Nobody's sulking backwards, so the Moon runs the mood and everyone else behaves.";
    var ph = moonPhase(jd), nx = nextPhase(jd), nextTxt = "";
    if (nx.full && (!nx.newm || nx.full <= nx.newm)) nextTxt = " Next full moon " + jdToStr(nx.full) + ".";
    else if (nx.newm) nextTxt = " Next new moon " + jdToStr(nx.newm) + ".";
    var phName = ph.name.charAt(0).toUpperCase() + ph.name.slice(1);
    var h = (offNow ? "<p class='src'><b>Dial parked on " + jdToStr(jd) +
      ".</b> This card reads the sky for that day. Press Now under the map to come back to today.</p>" : "") +
      "<p class='mood'>" + mood + "</p>" +
      "<p><b>Moon:</b> " + SM.fmtPos(moon) + ", in " + SM.nakOf(moon.dlon) + ". " +
      phName + " moon, " + ph.lit + "% lit." + nextTxt +
      " It changes sign about every 2\u00bd days, so the mood forecast moves faster than the weather.</p>";
    if (window.PANCHANGA) {
      /* LITHA RULE (domain expert, 2026-08-06): the almanac is ALWAYS sidereal,
         whatever system the dial is set to — the litha is a published artifact,
         not the person's chart, so this is two frames on purpose, not mixed
         methods. The shipped data is sidereal-Lahiri native, so the RAW .lon
         values ARE the litha frame; never feed .dlon here. This deliberately
         REVERSES the 2026-07-08 selected-frame pin (that ruling was about
         mixing frames inside ONE chart; the chart layer still follows the
         selection). The star printed here is the litha's sidereal star — the
         Moon line above keeps the selected-frame nakshatra, and on tropical
         the two can genuinely differ. That is correct, not drift. */
      var pa = window.PANCHANGA.compute(jd, st[0].lon, moon.lon);
      h += "<p><b>Almanac (panchanga):</b> " + pa.vara.si + " (" + pa.vara.en + "), " +
        pa.tithi.paksha + " " + pa.tithi.name + " (lunar day " + pa.tithi.num + "), star <b>" +
        SM.nakOf(moon.lon).replace(/ p\d/, "") + "</b>, yoga <b>" + pa.yoga +
        "</b>, karana <b>" + pa.karana + "</b>" +
        (pa.vishti ? " (Vishti/Bhadra, the half-day the tradition avoids for new starts)" : "") +
        ". <span class='si'>The five limbs the litha lists each day: weekday, lunar day, star, yoga, karana. Always computed sidereally, the frame every litha is printed in, whatever the dial above is set to.</span></p>";
    }
    var retro = st.filter(function (b) { return b.spd < 0 && b.key !== "rahu" && b.key !== "ketu"; });
    h += "<p><b>Backwards (℞):</b> " + (retro.length ? retro.map(function (b) { return b.en; }).join(", ") : "nobody") +
      (retro.length ? ". Expect this to get blamed for something." : ". No retrograde excuses " + dayWord + ".") + "</p>";
    var tight = [];
    for (var i = 0; i < st.length; i++) for (var j = i + 1; j < st.length; j++) {
      if (st[i].key === "rahu" && st[j].key === "ketu") continue;
      var g = Math.abs(st[i].dlon - st[j].dlon) % 360; if (g > 180) g = 360 - g;
      if (g < 3) tight.push(st[i].en + " + " + st[j].en + " (" + g.toFixed(1) + "° apart)");
    }
    h += "<p><b>Line-ups " + dayWord + ":</b> " + (tight.length ? tight.join("; ") : "none within 3\u00b0, a quiet sky") + ".</p>";
    h += "<button class='btn act' id='explainToday' style='margin-top:6px'>Decode today's sky</button>";
    el.innerHTML = h;
    var btn = document.getElementById("explainToday");
    if (btn) btn.addEventListener("click", function () {
      window.SMDecode && SMDecode.ask("give me today's cosmic weather in one paragraph. What would someone into the stars notice today, and why?");
    });
  }
  renderToday();
  renderCalendar();
  /* zodiac switch: the Moon's sign here + the diary's ingress signs/dates are in
     the active frame, so redraw both when the dial's system changes (audit P2) */
  document.addEventListener("sm:zodiac", function () { renderToday(); renderCalendar(); });
  /* dial time moved (jump/scrub/play/Now — sprint T0): the card follows the
     dial's date. Throttled at the source, so this can re-render directly.
     The diary stays anchored to now (it's a "what's coming" list). */
  document.addEventListener("sm:time", renderToday);
  /* full sky grid swapped in (lazy load): the diary can now scan the wider window
     and the off-map guard has moved, so re-render both */
  document.addEventListener("sm:skyfull", function () { renderToday(); renderCalendar(); });
  /* keep "today" actually today: recompute on foreground return + timer */
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") renderToday();
  });
  window.addEventListener("focus", renderToday);
  window.addEventListener("pageshow", renderToday);

  setInterval(renderToday, 300000);
})();
