/* iPhone "add to home screen" hint. The PWA is the phone app (manifest + SW +
   apple-touch-icon all ship), so iPhone Safari visitors get one dismissible
   line explaining Add to Home Screen. Dismissal is remembered so it never nags.
   (The Android Play-store banner that used to live here was retired with the
   Play build.) */
(function () {
  "use strict";

  /* iPhone path (2026-08-11): there's no App Store build and never will be —
     the PWA IS the iPhone app (manifest + SW + apple-touch-icon all ship).
     Safari visitors get one dismissible line explaining Add to Home Screen.
     iPhone friends arrive via shared links. */
  var iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);   /* iPadOS lies */
  var standalone0 = (window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches)) || window.navigator.standalone === true;
  if (iOS && !standalone0) {
    var iosDone = false;
    try { iosDone = !!localStorage.getItem("sm_ioshint_dismissed"); } catch (e) {}
    if (!iosDone) {
      var ibar = document.createElement("div");
      ibar.id = "getAppBar";
      ibar.innerHTML = "<span class='ga-t'>Keep it like an app: tap Share, then <b>Add to Home Screen</b></span>" +
        "<button class='ga-x' type='button' aria-label='Dismiss'>Got it</button>";
      document.body.insertBefore(ibar, document.body.firstChild);
      ibar.querySelector(".ga-x").addEventListener("click", function () {
        ibar.remove();
        try { localStorage.setItem("sm_ioshint_dismissed", "1"); } catch (e) {}
        if (window.smTrack) smTrack("ioshint_dismissed");
      });
      if (window.smTrack) smTrack("ioshint_shown");
    }
  }
})();
