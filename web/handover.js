/* Star Math: receive charts handed over from an older address.

   Saved charts live in localStorage, which belongs to one origin, so when the app
   moves the OLD address serves a small "we've moved" page that packs them into the
   URL fragment and sends the user here: #handover=<base64url JSON>. A fragment is
   never sent to any server. The payload is untrusted input like a backup file, so
   charts go through SMPeople.importAll (same clamp + duplicate check): a repeat
   handover adds nothing. Settings are copied only where this origin has none yet.
   Runs right after people.js, before the rest of the app; reloads once if anything
   was added so every panel boots with the charts. */
(function () {
  "use strict";
  var NOTE = "sm_handover_note", PUSH = "sm_handover_push";
  /* settings the user chose at the old address; never the push state (a push
     subscription can't move between origins) or one-off tester flags */
  var SETTINGS = ["sm_zodiac", "sm_theme", "sm_theme_userset", "sm_intro_seen", "sm_audio",
    "sm_ioshint_dismissed", "sm_getapp_dismissed", "sm_seeds"];

  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {}
    return null;
  }
  function decode(s) {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }

  function receive() {
    var m = /(?:^#|&)handover=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (!m) return;
    /* strip the payload from the address bar and history first, whatever happens next;
       keep any other fragment (#p= share links) */
    var rest = location.hash.replace(/(?:^#|&)handover=[A-Za-z0-9_-]+/, "").replace(/^&/, "");
    history.replaceState(null, "", location.pathname + location.search + (rest ? "#" + rest.replace(/^#?/, "") : ""));
    var data = null;
    try { data = decode(m[1]); } catch (e) {}
    var p = window.SMPeople;
    if (!data || data.app !== "star-math" || !p) { window.smTrack && smTrack("handover_bad"); return; }

    var res = p.importAll(data.backup || { people: [] }) || { added: 0, duplicate: 0 };
    var s = data.settings || {};
    for (var i = 0; i < SETTINGS.length; i++) {
      var k = SETTINGS[i];
      if (typeof s[k] === "string" && ls(k) === null) ls(k, s[k]);
    }
    if (data.pushWasOn) ls(PUSH, "1");
    window.smTrack && smTrack(res.added ? "handover_ok" : "handover_nothing_new");
    if (res.added) {
      ls(NOTE, String(res.added));
      location.reload();
      return true;            /* this document is going away: leave the note for the reloaded one */
    }
    return false;
  }

  function afterReload() {
    var n = ls(NOTE);
    if (n) {
      try { localStorage.removeItem(NOTE); } catch (e) {}
      var t = "Your " + plural(+n || 0, "chart") + " moved to the new address. Add this page to your home screen.";
      if (window.SMPeople && SMPeople.toast) SMPeople.toast(t);
    }
    if (ls(PUSH) !== "1" || !window.SMPush || !("PushManager" in window)) return;
    /* the subscribe call must come from a tap, so offer a button once */
    var bar = document.createElement("div");
    bar.className = "handover-push";
    bar.setAttribute("role", "dialog");
    bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:9999;" +
      "padding:14px 16px;border-radius:14px;background:#1d1b2e;color:#fff;box-shadow:0 6px 24px rgba(0,0,0,.45);font:15px/1.4 system-ui,sans-serif";
    bar.innerHTML = '<div style="margin-bottom:10px">Your daily notification was on at the old address. Turn it on here too?</div>' +
      '<button type="button" data-a="on" style="padding:8px 14px;border-radius:10px;border:0;background:#f5c542;color:#111;font-weight:600;margin-right:8px">Turn on</button>' +
      '<button type="button" data-a="no" style="padding:8px 14px;border-radius:10px;border:1px solid #666;background:transparent;color:#fff">Not now</button>';
    bar.addEventListener("click", function (e) {
      var a = e.target && e.target.getAttribute("data-a");
      if (!a) return;
      try { localStorage.removeItem(PUSH); } catch (er) {}
      bar.remove();
      if (a === "on") {
        SMPush.subscribe().then(function () { window.smTrack && smTrack("handover_push_on"); }, function () {});
      }
    });
    document.body.appendChild(bar);
  }

  if (receive()) return;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", afterReload);
  else afterReload();
})();
