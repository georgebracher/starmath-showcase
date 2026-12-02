/* Star Math — share the sky. Composites the live dial canvas + the "Star Math"
   wordmark + the current sky date + a watermark of this site's address into one branded
   PNG (portrait, post-friendly), then offers it to the native share sheet with a
   plain download fallback. No third-party libs, no links: a low-friction image the
   brand rides on. Tester ask (ticket #3 sibling). */
(function () {
  "use strict";
  var btn = document.getElementById("shareBtn");
  if (!btn) return;

  function v(name, fb) {
    var x = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return x || fb;
  }
  var SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif';

  function render() {
    var map = document.getElementById("map");
    var W = 1080, H = 1350;
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    var g = c.getContext("2d");
    var sky0 = v("--sky-0", "#0a0e1b"), sky1 = v("--sky-1", "#111830");
    var grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, sky0); grad.addColorStop(1, sky1);
    g.fillStyle = grad; g.fillRect(0, 0, W, H);

    var ink = v("--ink", "#eef1fb"), brass = v("--brass-2", "#f0c877"), muted = v("--muted", "#98a2c4"), faint = v("--faint", "#868fb4");

    /* wordmark: "Star " (ink) + "Math" (brass italic), centred as one unit */
    g.textBaseline = "alphabetic"; g.textAlign = "left";
    g.font = "600 66px " + SERIF; var starW = g.measureText("Star ").width;
    g.font = "italic 600 66px " + SERIF; var mathW = g.measureText("Math").width;
    var x0 = W / 2 - (starW + mathW) / 2, y0 = 132;
    g.font = "600 66px " + SERIF; g.fillStyle = ink; g.fillText("Star ", x0, y0);
    g.font = "italic 600 66px " + SERIF; g.fillStyle = brass; g.fillText("Math", x0 + starW, y0);

    /* subtitle: caption WHAT THE DIAL IS SHOWING (2026-07-09: a shared birth chart
       used to be mislabelled "the real sky"). Carries the NAME and, for a birth
       chart, the BIRTH DATE — deliberate and user-initiated, disclosed in
       privacy.html (the earlier "never birth data" claim here was false). */
    var view = (window.SM && SM.dialView) ? SM.dialView() : null;
    var when = "";
    try { when = (document.getElementById("dateRead").textContent || "").trim(); } catch (e) {}
    if (!when || /^Birth chart/.test(when)) when = "";
    var line;
    if (view && !view.transit) {
      var bd = "";
      try { bd = window.SMCore && SMCore.jdToStr ? SMCore.jdToStr(view.jd) : ""; } catch (e) {}
      line = (view.name ? view.name + "'s birth sky" : "a birth sky") + (bd ? " · " + bd : "");
    } else if (view && view.transit) {
      line = "today over " + (view.name ? view.name + "'s" : "a") + " chart" + (when ? " · " + when : "");
    } else {
      line = "the real sky · " + (when || new Date().toUTCString().replace(/ GMT$/, " UT"));
    }
    g.textAlign = "center"; g.font = "30px system-ui,-apple-system,sans-serif"; g.fillStyle = muted;
    g.fillText(line, W / 2, 188);

    /* the dial, drawn to fit, aspect preserved */
    if (map && map.width && map.height) {
      var box = 900, top = 244;
      var s = Math.min(box / map.width, box / map.height);
      var dw = map.width * s, dh = map.height * s;
      try { g.drawImage(map, W / 2 - dw / 2, top + (box - dh) / 2, dw, dh); } catch (e) {}
    }

    g.font = "italic 30px " + SERIF; g.fillStyle = muted;
    g.fillText("plain-English astrology", W / 2, 1210);
    g.font = "600 27px system-ui,-apple-system,sans-serif"; g.fillStyle = faint;
    g.fillText(location.host, W / 2, 1270);

    return new Promise(function (res) { c.toBlob(function (b) { res(b); }, "image/png"); });
  }

  function share() {
    btn.disabled = true;
    render().then(function (blob) {
      btn.disabled = false;
      if (!blob) return;
      var file = new File([blob], "star-math-sky.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "Star Math", text: "the real sky, right now · " + location.host }).catch(function () {});
        window.smTrack && smTrack("share_sheet");
      } else {
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "star-math-sky.png";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
        window.smTrack && smTrack("share_download");
      }
    }).catch(function () { btn.disabled = false; });
  }

  btn.addEventListener("click", share);
  window.SMShare = { render: render };   /* render exposed for the smoke */
})();
