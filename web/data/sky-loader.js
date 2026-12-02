/* Background loader for the FULL sky grid (1900-2100). The app boots on the small
   sky-core.js; this fetches the full file, retries a few times with backoff on a
   flaky connection, and swaps it in via window.SMUpgradeSky (no reload). If every
   attempt fails, the app keeps working on the core window. */
(function () {
  "use strict";
  if (!window.SMUpgradeSky) return;                 /* app didn't boot -> nothing to upgrade */
  var URL_FULL = "data/sky.js";
  var TRIES = 4, BACKOFF = [900, 2000, 4000, 8000];

  function parse(text) {
    /* sky.js is `window.SKY={...};` — take the object WITHOUT clobbering the live
       window.SKY the app already boot-loaded from the core */
    return JSON.parse(text.replace(/^\s*window\.SKY\s*=\s*/, "").replace(/;\s*$/, ""));
  }

  function attempt(n, bust) {
    /* a REJECTED swap means the cached full grid is from another dataset
       generation (stale service-worker copy after a deploy): retry once with a
       cache-busting query, which also refreshes the SW's stored copy */
    fetch(bust ? URL_FULL + "?fresh=" + Date.now() : URL_FULL)
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .then(function (t) {
        if (!window.SMUpgradeSky(parse(t))) throw new Error("swap rejected");
        window.__smSkyFull = true;                   /* test/observability hook */
        if (window.smTrack) smTrack("sky_full_loaded");
      })
      .catch(function (err) {
        var stale = String(err && err.message).indexOf("swap rejected") >= 0;
        if (n + 1 < TRIES) setTimeout(function () { attempt(n + 1, stale || bust); }, BACKOFF[n] || 8000);
        else { window.__smSkyFailed = true; if (window.smTrack) smTrack("sky_full_failed"); }
      });
  }

  /* let first paint settle so the big fetch never competes with boot */
  if (window.requestIdleCallback) requestIdleCallback(function () { attempt(0); }, { timeout: 2500 });
  else setTimeout(function () { attempt(0); }, 1200);
})();
