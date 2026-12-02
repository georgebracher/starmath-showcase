/* Star Math daily push — LIVE for all users since 2026-07-08 (was a dark build;
   the opt-in row shows on the me-today card once a "me" chart is saved).

   Privacy architecture: the server NEVER sees a chart. It stores only an
   anonymous push subscription and sends an EMPTY daily tickle (no payload).
   The app precomputes the next week of notification lines from the on-device
   chart and stashes them in Cache Storage; the service worker wakes on the
   tickle, reads today's stashed line, and shows it. All astrology on-device. */
(function () {
  "use strict";
  /* the site's VAPID public key: tools/publish.mjs stamps it in from config.env (npm run setup
     generates the pair; the private half is a secret on the push-sender Worker) */
  var PUB = "%%VAPID_PUBLIC%%";
  var API = "/api/starmath/push";
  var dark = (function () {
    try {
      if (/[?&]push=1/.test(location.search)) { localStorage.setItem("sm_push_dark", "1"); }
      return localStorage.getItem("sm_push_dark") === "1";
    } catch (e) { return false; }
  })();

  function b64uToBytes(s) {
    var pad = "=".repeat((4 - (s.length % 4)) % 4);
    var raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  /* ---- note precompute: the on-device brain writes what the SW will say.
     window.SMPushNotes(list) is filled by people.js after each render — an
     array of {day:"YYYY-MM-DD", title, body}, today + next 6 days. */
  window.SMPushStash = function (notes) {
    if (!("caches" in window)) return;
    caches.open("sm-store").then(function (c) {
      c.put("/sm/push-notes", new Response(JSON.stringify(notes || []), {
        headers: { "content-type": "application/json" }
      }));
    }).catch(function () {});
  };

  /* ---- subscribe / unsubscribe ---- */
  function subscribe() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      return Promise.reject(new Error("no push support"));
    }
    return Notification.requestPermission().then(function (perm) {
      if (perm !== "granted") throw new Error("permission " + perm);
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(PUB) });
    }).then(function (sub) {
      return postSub(sub).then(function (r) {
        if (!r.ok) throw new Error("subscribe store failed " + r.status);
        try { localStorage.setItem("sm_push_on", "1"); } catch (e) {}
        return true;
      });
    });
  }
  /* subscription + the device's IANA timezone, so the daily tickle lands at
     ~8am LOCAL, not 8am ours. The zone is the only extra datum stored. */
  function postSub(sub) {
    var tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    return fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sub: sub.toJSON(), tz: tz })
    });
  }
  /* delete the server-side record and INSIST on an OK: a 429/503 used to be
     swallowed, clearing local state while the endpoint + keys stayed in SMDATA
     (audit 2026-07-22). A failed delete is remembered and retried on next open. */
  function deleteRemote(endpoint) {
    return fetch(API, { method: "DELETE", headers: { "content-type": "application/json" },
      body: JSON.stringify({ endpoint: endpoint }) })
      .then(function (r) {
        if (!r.ok) throw new Error("delete failed " + r.status);
        try { localStorage.removeItem("sm_push_del_retry"); } catch (e) {}
        return true;
      });
  }
  /* on app open: finish any unfinished server-side deletion, then (push still on)
     keep the stored zone fresh for travellers by quietly re-registering */
  if ("serviceWorker" in navigator && "PushManager" in window) {
    try {
      var pendingDel = localStorage.getItem("sm_push_del_retry");
      if (pendingDel) deleteRemote(pendingDel).catch(function () {});
      if (localStorage.getItem("sm_push_on") === "1") {
        if (!localStorage.getItem("sm_me")) {
          /* their chart is gone but the subscription survived — a deleted user
             kept getting generic daily pushes forever (audit 2026-07-22) */
          teardown();
        } else if (Notification.permission === "granted") {
          navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); })
            .then(function (sub) { if (sub) postSub(sub); }).catch(function () {});
        }
      }
    } catch (e) {}
  }

  function unsubscribe() {
    return navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription();
    }).then(function (sub) {
      if (!sub) return true;
      var ep = sub.endpoint;
      return sub.unsubscribe().then(function () {
        return deleteRemote(ep).catch(function () {
          /* the subscription itself is dead (no more pushes reach this device);
             only the server record lingers — retry next open, and say so */
          try { localStorage.setItem("sm_push_del_retry", ep); } catch (e) {}
          return false;
        });
      });
    }).then(function (remoteOk) {
      try { localStorage.removeItem("sm_push_on"); } catch (e) {}
      return remoteOk !== false;
    });
  }
  /* silent full stop, for when the "me" chart is deleted: same as unsubscribe
     but never throws (nothing to show the user — their data is being removed) */
  function teardown() {
    try { if (localStorage.getItem("sm_push_on") !== "1") return Promise.resolve(true); } catch (e) {}
    return unsubscribe().catch(function () {
      try { localStorage.removeItem("sm_push_on"); } catch (e) {}
      return false;
    });
  }
  window.SMPush = { subscribe: subscribe, unsubscribe: unsubscribe, teardown: teardown, dark: dark };

  /* ---- opt-in UI: a small row on the me-today card. Needs a saved "me" chart
     (the nudge is YOUR own daily sky). Surfaced for all users 2026-07-08; the
     ?push=1 / sm_push_dark flag is now vestigial. ---- */
  function wire() {
    var el = document.getElementById("meToday");
    if (!el || !el.classList.contains("show") || el.querySelector(".pushrow")) return;
    var on = false;
    try { on = localStorage.getItem("sm_push_on") === "1"; } catch (e) {}
    var row = document.createElement("div");
    row.className = "pushrow";
    row.style.cssText = "margin-top:10px;padding-top:9px;border-top:1px solid rgba(208,218,255,.10)";
    row.innerHTML = "<button class='btn" + (on ? "" : " act") + "' id='pushBtn'>" +
      (on ? "Daily sky nudge is on. Tap to turn off" : "Get a daily nudge about your sky") + "</button>" +
      "<span class='fb-status' id='pushStatus'></span>";
    el.appendChild(row);
    row.querySelector("#pushBtn").addEventListener("click", function () {
      var btn = this, st = document.getElementById("pushStatus");
      var isOn = false;
      try { isOn = localStorage.getItem("sm_push_on") === "1"; } catch (e) {}
      btn.disabled = true;
      (isOn ? unsubscribe() : subscribe()).then(function (fullOk) {
        btn.disabled = false;
        var now = !isOn;
        btn.textContent = now ? "Daily sky nudge is on. Tap to turn off" : "Get a daily nudge about your sky";
        btn.classList.toggle("act", !now);   /* prominent while OFF (prompt opt-in), calm once ON */
        st.textContent = now ? "You'll get one quiet note a day."
          : (fullOk === false ? "Off on this device. Server cleanup finishes on your next visit." : "Off.");
        window.smTrack && smTrack(now ? "push_on" : "push_off");
      }).catch(function (e) {
        btn.disabled = false;
        st.textContent = String(e.message || e).indexOf("permission") >= 0
          ? "Notifications are blocked for this site." : "Didn't work, try again.";
      });
    });
  }
  new MutationObserver(wire).observe(document.body, { childList: true, subtree: true });
  wire();
})();
