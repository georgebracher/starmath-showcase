/* Anonymous usage counts. Event names only: no ids, no cookies, no text.
   Exists so we can find where people get stuck, nothing else. */
(function () {
  "use strict";
  /* only on the deployed site (any https host): a local preview has no server bit */
  if (!(location.protocol === "https:" && !/^(localhost|127\.|\[::1\]$)/.test(location.hostname))) {
    window.smTrack = function () {};
    return;
  }
  var q = {};
  window.smTrack = function (name) { q[name] = (q[name] || 0) + 1; };
  function flush() {
    var keys = Object.keys(q);
    if (!keys.length) return;
    var events = keys.map(function (k) { return { t: k, n: q[k] }; });
    q = {};
    try {
      navigator.sendBeacon("/api/starmath/metrics",
        new Blob([JSON.stringify({ events: events })], { type: "application/json" }));
    } catch (e) {}
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flush();
  });
  setInterval(flush, 45000);
  smTrack("visit");
})();
