/* Compositor starfield. Paint-once canvases + CSS drift on the GPU thread
   (no requestAnimationFrame, so the main thread stays free for the dial), two
   depth layers for parallax, stars coloured by rough stellar temperature, a
   few DOM twinkles and one idle shooting star. Honours prefers-reduced-motion
   (static field) and drops the extras on low-end / data-saver devices. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lite = (navigator.connection && navigator.connection.saveData) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 3);
  if (lite) document.documentElement.classList.add("sky-lite");
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  /* per-theme particle field: same GPU drift for every theme (the motion the owner
     likes), only the specks change. cosmic = stars; litha = warm dust motes,
     sparser, bigger, softer, like candlelit air on old paper. */
  var PARTICLES = {
    cosmic: { stops: [[0.70, "223,230,255"], [0.88, "240,212,155"], [1, "150,180,255"]], dens: 1, sz: 1, amul: 1 },
    litha:  { stops: [[0.6, "150,110,62"], [1, "120,84,44"]], dens: 0.5, sz: 1.7, amul: 0.7 },
    tide:   { stops: [[0.7, "70,150,155"], [1, "110,175,180"]], dens: 0.5, sz: 1.7, amul: 0.6 },   /* foam flecks */
    grove:  { stops: [[0.65, "150,160,88"], [1, "120,140,70"]], dens: 0.5, sz: 1.8, amul: 0.6 },   /* drifting pollen */
    ember:  { stops: [[0.7, "245,160,95"], [1, "220,120,60"]], dens: 0.85, sz: 1.2, amul: 0.9 }    /* rising sparks */
  };
  function activeTheme() { return document.documentElement.getAttribute("data-theme") || "cosmic"; }
  function cfg() { return PARTICLES[activeTheme()] || PARTICLES.cosmic; }
  function starColor() {
    var r = Math.random(), st = cfg().stops;
    for (var i = 0; i < st.length; i++) if (r < st[i][0]) return "rgba(" + st[i][1] + ",";
    return "rgba(" + st[st.length - 1][1] + ",";
  }

  var DEFS = [
    { id: "sf-far", n: 0.00022, r: [0.3, 0.8], a: [0.16, 0.5] },
    { id: "sf-near", n: 0.00010, r: [0.7, 1.5], a: [0.38, 0.85] }
  ];
  var layers = (lite ? DEFS.slice(0, 1) : DEFS).map(function (d) {
    var cv = document.createElement("canvas");
    cv.id = d.id; cv.className = "sf"; cv.setAttribute("aria-hidden", "true");
    document.body.insertBefore(cv, document.body.firstChild);
    return { cv: cv, ctx: cv.getContext("2d"), d: d };
  });

  function paint() {
    var ow = Math.round(window.innerWidth * 1.16), oh = Math.round(window.innerHeight * 1.16);
    layers.forEach(function (ly) {
      ly.cv.width = ow * dpr; ly.cv.height = oh * dpr;
      var ctx = ly.ctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, ow, oh);
      var c = cfg();
      var count = Math.round(ow * oh * ly.d.n * c.dens);
      for (var i = 0; i < count; i++) {
        var rr = (ly.d.r[0] + Math.random() * (ly.d.r[1] - ly.d.r[0])) * c.sz;
        var a = (ly.d.a[0] + Math.random() * (ly.d.a[1] - ly.d.a[0])) * c.amul;
        ctx.beginPath();
        ctx.arc(Math.random() * ow, Math.random() * oh, rr, 0, 6.283);
        ctx.fillStyle = starColor() + a.toFixed(2) + ")";
        ctx.fill();
      }
    });
  }

  if (!reduce && !lite) {
    for (var i = 0; i < 14; i++) {
      var s = document.createElement("span"); s.className = "sf-tw";
      s.style.left = (Math.random() * 100).toFixed(1) + "%";
      s.style.top = (Math.random() * 100).toFixed(1) + "%";
      s.style.animationDuration = (2.5 + Math.random() * 4).toFixed(1) + "s";
      s.style.animationDelay = (-Math.random() * 6).toFixed(1) + "s";
      document.body.insertBefore(s, document.body.firstChild);
    }
    document.body.insertBefore(Object.assign(document.createElement("span"), { className: "sf-shoot" }), document.body.firstChild);
  }

  paint();
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(paint, 250); });
  /* theme switch: repaint the field in the new theme's particles (drift is CSS, stays) */
  document.addEventListener("sm:theme", paint);
})();
