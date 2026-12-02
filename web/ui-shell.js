/* Star Math — page chrome, shared by everything: the coach banner, keyboard
   access, tap-away, scrim, the guided tour, and the alpha feedback box. Split
   out of decoder.js 2026-07-07 (audit: accretion). No decoder dependencies. */
(function () {
  "use strict";
  var SM = window.SM;

  /* last few page errors, for the feedback state snapshot — AND an anonymous
     beacon, so silent breakage on real devices reaches us without anyone
     writing feedback. Deduped per session + server-deduped per day; capped at
     3 sends per session so a render loop can't spam. */
  window.SMErrors = [];
  var sentErr = {}, errSends = 0;
  function noteError(msg, src) {
    msg = String(msg || "").slice(0, 200);
    window.SMErrors.push(msg);
    if (window.SMErrors.length > 5) window.SMErrors.shift();
    var sig = msg.slice(0, 80);
    if (sentErr[sig] || errSends >= 3 || !navigator.onLine) return;
    sentErr[sig] = 1; errSends++;
    try {
      fetch("/api/starmath/errors", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ msg: msg, src: String(src || "").slice(0, 200),
          /* automatic report: omit the user's chat text (privacy) */
          state: window.SMState ? window.SMState(false) : "" })
      }).catch(function () {});
    } catch (e) {}
  }
  window.addEventListener("error", function (e) {
    /* Only report errors from OUR OWN scripts. Third-party noise was paging the owner:
       Cloudflare's analytics beacon (static.cloudflareinsights.com) calls .at() and
       throws on old Chrome (<92), browser extensions throw in the page, and opaque
       cross-origin failures arrive as a bare "Script error." with no filename. None
       are our bug. Our scripts always load from the page's own origin. */
    var src = e.filename || "";
    if (!src || src.indexOf(location.origin + "/") !== 0) return;
    noteError(e.message || e, src + ":" + (e.lineno || 0));
  });
  window.addEventListener("unhandledrejection", function (e) {
    /* same own-origin discipline as the error handler (audit 2026-07-09): a rejection
       whose stack points at another origin (CF's beacon, an extension) is not our bug.
       A stack mentioning us, or a bare string/stackless reason (our own explicit
       rejects), still reports. */
    var stack = (e.reason && e.reason.stack) || "";
    if (/https?:\/\/|chrome-extension:|moz-extension:/.test(stack) && stack.indexOf(location.origin + "/") < 0) return;
    noteError("promise: " + (e.reason && e.reason.message || e.reason), "");
  });

  /* first-run intro: a ONE-TIME modal (not the old bottom coach bar, which
     auto-faded after 12s before testers scrolled to it — 2026-07-08). In the
     installed app the localStorage flag persists, so it shows exactly once. The
     "what can I tap?" chip still launches the tour anytime after. */
  (function intro() {
    var m = document.getElementById("introModal");
    if (!m) return;
    var seen = false;
    try { seen = localStorage.getItem("sm_intro_seen") === "1"; } catch (e) {}
    if (seen) return;
    var done = function () {
      m.hidden = true;
      try { localStorage.setItem("sm_intro_seen", "1"); } catch (e) {}
    };
    m.hidden = false;
    if (window.smTrack) smTrack("intro_shown");
    document.getElementById("introGot").addEventListener("click", done);
    document.getElementById("introClose").addEventListener("click", done);
    var t = document.getElementById("introTour");
    if (t) t.addEventListener("click", function () {
      done();
      var b = document.getElementById("tourBtn"); if (b) b.click();
      if (window.smTrack) smTrack("intro_tour");
    });
    m.addEventListener("click", function (ev) { if (ev.target === m) done(); });   /* backdrop tap */
  })();

  /* ---- keyboard access (audit 2026-07-07): the tappable rows are generated
     markup, so wire access once, by delegation: give every actionable row a
     tabindex as it appears, activate on Enter/Space, close sheets on Escape.
     The numbers table + rows mirror every canvas tap target, so the keyboard
     path covers the dial's content too. */
  var ROW_SEL = ".prow,.tasp,.synprow,.fev,#tbody tr,.backchart,.backsyn";
  new MutationObserver(function () {
    document.querySelectorAll(ROW_SEL).forEach(function (el) {
      if (!el.hasAttribute("tabindex")) { el.setAttribute("tabindex", "0"); el.setAttribute("role", "button"); }
    });
  }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      if (window.closeTray) window.closeTray();
      var o0 = document.getElementById("decodeOut");
      if (o0) o0.classList.remove("show");
      return;
    }
    if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches(ROW_SEL)) {
      ev.preventDefault();
      ev.target.click();
    }
  });

  /* tap-away: anything open closes on the next tap somewhere neutral */
  document.addEventListener("click", function (ev) {
    /* a target that re-rendered itself out of the DOM (e.g. a numbers-table row
       whose tap rebuilds the table) is an in-app interaction, not a neutral tap,
       so its ancestry check would wrongly miss and close the sheet just opened */
    if (!ev.target || !document.body.contains(ev.target)) return;
    if (ev.target.closest("#tray,#decodeOut,.ask,.mapcard,.controls,.tablecard,.tour-tip,input,select,button,textarea,label")) return;
    if (window.closeTray) window.closeTray();
    var o = document.getElementById("decodeOut");
    if (o) o.classList.remove("show");
  });

  /* scrim: dim the screen behind an open sheet, tap the backdrop to close.
     One observer on the two sheets so no open/close call site has to change. */
  (function () {
    var scrim = document.getElementById("scrim");
    var sheets = [document.getElementById("tray"), document.getElementById("decodeOut")].filter(Boolean);
    if (!scrim || !sheets.length) return;
    function sync() { scrim.classList.toggle("on", sheets.some(function (s) { return s.classList.contains("show"); })); }
    var mo = new MutationObserver(sync);
    sheets.forEach(function (s) { mo.observe(s, { attributes: true, attributeFilter: ["class"] }); });
    scrim.addEventListener("click", function () {
      sheets.forEach(function (s) { s.classList.remove("show"); });
      if (window.closeTray) window.closeTray();
    });
  })();
  /* modal a11y (audit 2026-07-22): keep Tab cycling INSIDE an open dialog and
     hand focus back to where it was on close. Returns a release() function. */
  window.SMTrapFocus = function (box) {
    var prev = document.activeElement;
    function grab(e) {
      if (e.key !== "Tab") return;
      var f = box.querySelectorAll("a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex='-1'])");
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", grab, true);
    return function () {
      document.removeEventListener("keydown", grab, true);
      if (prev && prev.focus && document.contains(prev)) try { prev.focus(); } catch (e) {}
    };
  };
  /* alpha feedback: a floating button (top-right, always reachable — even with a
     sheet drawer open, the old bottom card was blocked by it; the owner 2026-07-08)
     opens a modal that floats over everything. */
  (function () {
    var send = document.getElementById("fbSend");
    if (!send) return;
    var fab = document.getElementById("fbFab"), modal = document.getElementById("fbModal");
    var fbTrap = null;
    function open() {
      if (modal) {
        modal.hidden = false; window.smTrack && smTrack("feedback_open");
        if (!fbTrap && window.SMTrapFocus) fbTrap = SMTrapFocus(modal);
      }
      var ta = document.getElementById("fbText"); if (ta) setTimeout(function () { ta.focus(); }, 60);
    }
    function close() {
      stopRec(); if (modal) modal.hidden = true;
      if (fbTrap) { fbTrap(); fbTrap = null; }
    }
    window.SMFeedback = { open: open, close: close };

    /* voice note: many users would rather talk than type
       (2026-07-08). Record with MediaRecorder, ship as base64 with the note. */
    var mic = document.getElementById("fbMic"), vst = document.getElementById("fbVoiceStatus");
    var mr = null, chunks = [], audioB64 = "", startT = 0, vtimer = null, pendingSend = false;
    var canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    if (mic && !canRec) mic.style.display = "none";
    function resetVoice() { audioB64 = ""; chunks = []; if (vst) vst.textContent = ""; if (mic) { mic.textContent = "🎤 Record a voice note"; mic.classList.remove("rec"); } }
    /* stop any in-progress recording. The mic used to keep recording after the
       user pressed Send (or closed the modal) until the take finished; now any
       other action ends it (the owner 2026-07-08). Returns true if it was recording. */
    function stopRec() { if (mr && mr.state === "recording") { mr.stop(); return true; } return false; }
    if (mic && canRec) mic.addEventListener("click", function () {
      if (mr && mr.state === "recording") { mr.stop(); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        chunks = []; mr = new MediaRecorder(stream);
        mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        mr.onstop = function () {
          stream.getTracks().forEach(function (t) { t.stop(); });
          clearInterval(vtimer);
          var secs = Math.round((Date.now() - startT) / 1000);
          var reader = new FileReader();
          reader.onloadend = function () {
            audioB64 = String(reader.result).split(",")[1] || "";
            vst.textContent = "voice note ready (" + secs + "s)";
            mic.textContent = "🎤 Re-record"; mic.classList.remove("rec");
            if (pendingSend) { pendingSend = false; send.disabled = false; doSend(); }   /* Send was pressed mid-record: now the note's finalized, ship it */
          };
          reader.readAsDataURL(new Blob(chunks, { type: "audio/webm" }));
        };
        mr.start(); startT = Date.now(); mic.textContent = "⏹ Stop"; mic.classList.add("rec");
        var tick = function () { vst.textContent = "recording… " + Math.round((Date.now() - startT) / 1000) + "s (tap to stop)"; };
        tick(); vtimer = setInterval(tick, 500);
        setTimeout(function () { if (mr && mr.state === "recording") mr.stop(); }, 90000);   /* 90s cap */
      }).catch(function () { vst.textContent = "mic blocked. You can still type."; });
    });
    if (fab) fab.addEventListener("click", open);
    var x = document.getElementById("fbClose"); if (x) x.addEventListener("click", close);
    /* click the dark backdrop (not the box) to dismiss */
    if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal && !modal.hidden) close(); });
    function doSend() {
      var t = (document.getElementById("fbText").value || "").trim();
      var status = document.getElementById("fbStatus");
      if (!t && !audioB64) { status.textContent = "Type something or record a note first."; return; }
      send.disabled = true; status.textContent = audioB64 ? "Sending (with voice note)…" : "Sending…";
      fetch("/api/starmath/feedback", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: t, contact: (document.getElementById("fbContact").value || "").trim(),
          audio: audioB64,
          /* what the app was showing when they hit send — a tester saying
             "this is wrong" is only debuggable with the view attached
             (2026-07-08: the time-travelled-dial chat bug took a user
             screenshot to diagnose; this snapshot would have said it all) */
          state: window.SMState ? window.SMState() : "" })
      }).then(function (r) { return r.json(); }).then(function (d) {
        send.disabled = false;
        if (d && d.ok) {
          status.textContent = d.id ? "Got it. Ticket #" + d.id + ". Thanks." : "Got it. Thanks.";
          document.getElementById("fbText").value = "";
          document.getElementById("fbContact").value = "";
          var wasVoice = !!audioB64;
          resetVoice();   /* clears audioB64, so read it BEFORE for the metric */
          window.smTrack && smTrack(wasVoice ? "feedback_sent_voice" : "feedback_sent");
          setTimeout(function () { close(); status.textContent = ""; }, 1200);   /* dismiss the modal */
        } else { status.textContent = "Didn't send, try again in a moment."; }
      }).catch(function () { send.disabled = false; status.textContent = "Didn't send, try again in a moment."; });
    }
    send.addEventListener("click", function () {
      if (pendingSend) return;                 /* already finalizing a note to send */
      /* if the mic is still live, end it FIRST, then send once the note finalizes
         (reader.onloadend fires doSend). Fixes the recording running on through the send. */
      if (stopRec()) {
        pendingSend = true; send.disabled = true;
        var st = document.getElementById("fbStatus"); if (st) st.textContent = "Wrapping up your voice note…";
        return;
      }
      doSend();
    });
  })();

  /* ---- 'show me what's tappable' guided tour ---- */
  (function tour() {
    var btn = document.getElementById("tourBtn");
    if (!btn) return;
    var tip = null, glowEl = null, step = 0;
    var STEPS = [
      { canvas: "saturn", text: "<b>Planets:</b> tap any dot for what it is + where it sits" },
      { canvas: "moon", text: "<b>Even the Moon</b> opens, and so do the sign names round the edge" },
      { sel: "#askBox", text: "<b>Ask the sky:</b> type a question, or paste a line you didn't get, then hit Decode" },
      { sel: ".chips", text: "<b>These chips</b> answer the obvious questions" },
      { sel: "#tbody tr", text: "<b>Every row of numbers</b> opens a plain-English version" },
      { sel: "#feed .fev, #feedcard", text: "<b>The rare-events feed:</b> tap one to time-travel the dial to it" },
      { sel: "#peopleForm, #peopleList", text: "<b>Save a person</b>, then tap any placement in their chart for its angles" }
    ];
    function clear() {
      if (tip) tip.remove(); tip = null;
      if (glowEl) glowEl.classList.remove("tour-glow"); glowEl = null;
      SM.tourPulse(null);
    }
    function show(i) {
      clear();
      /* tester 2026-08-11: NO auto-advance (3.5s raced past anyone who
         actually tapped the thing being shown), and any sheet the user opened
         while trying a step must not sit over the next step's target */
      if (window.closeTray) window.closeTray();
      if (i >= STEPS.length) { window.smTrack && smTrack("tour_done"); step = 0; return; }
      var s = STEPS[i];
      if (s.canvas) {
        SM.tourPulse(s.canvas);
        document.getElementById("map").scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        glowEl = document.querySelector(s.sel);
        if (glowEl) { glowEl.classList.add("tour-glow"); glowEl.scrollIntoView({ behavior: "smooth", block: "center" }); }
      }
      tip = document.createElement("div");
      tip.className = "tour-tip";
      tip.innerHTML = s.text +
        " <span class='tour-next'>Next (" + (i + 1) + "/" + STEPS.length + ") ›</span>" +
        "<button class='tour-end' aria-label='end tour'>×</button>";
      tip.addEventListener("click", function (ev) {
        if (ev.target.closest(".tour-end")) { window.smTrack && smTrack("tour_skip"); clear(); step = 0; return; }
        step = i + 1; show(step);
      });
      document.body.appendChild(tip);
    }
    btn.addEventListener("click", function () { window.smTrack && smTrack("tour_start"); step = 0; show(0); });
    /* no auto-run: an uninvited tour scrolling the page confused real users.
       It starts from the chip or the banner link only. */
  })();
})();
