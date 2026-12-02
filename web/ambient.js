/* Star Math — generative ambient sound. No audio files (nothing to license/host, and
   the strict CSP blocks external media anyway): a soft evolving pad + gentle bell
   tones synthesised live with the Web Audio API, re-tuned per theme. Off by default;
   the toggle tap is the user gesture mobile autoplay needs. Tester request (ticket #3). */
(function () {
  "use strict";
  var AC = window.AudioContext || window.webkitAudioContext;

  /* per-theme: root note (Hz), pad waveform, lowpass cutoff, detune spread, a
     pentatonic scale for the bells (semitone offsets, always consonant), bell level,
     wash speed, and whether to add a watery noise layer. */
  var THEMES = {
    cosmic: { root: 110.0, wave: "sine",     cut: 900, det: 6, scale: [0, 3, 5, 7, 10], bell: 0.10, wash: 0.06 },
    litha:  { root: 82.41, wave: "triangle", cut: 620, det: 5, scale: [0, 2, 4, 7, 9],  bell: 0.08, wash: 0.05 },
    tide:   { root: 98.00, wave: "sine",     cut: 720, det: 7, scale: [0, 2, 5, 7, 9],  bell: 0.09, wash: 0.04, waves: true },
    grove:  { root: 87.31, wave: "triangle", cut: 660, det: 5, scale: [0, 3, 5, 8, 10], bell: 0.08, wash: 0.05 },
    ember:  { root: 73.42, wave: "sawtooth", cut: 540, det: 6, scale: [0, 3, 5, 7, 10], bell: 0.07, wash: 0.05 }
  };
  function theme() { return document.documentElement.getAttribute("data-theme") || "cosmic"; }

  var ctx = null, master = null, verb = null, voice = null, on = false, btn = null;

  function noiseBuffer(secs, decay) {
    var len = Math.floor(ctx.sampleRate * secs), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (decay ? Math.pow(1 - i / len, 2.6) : 1);
    }
    return buf;
  }
  function ensure() {
    if (ctx) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    verb = ctx.createConvolver(); verb.buffer = noiseBuffer(2.6, true);
    var wet = ctx.createGain(); wet.gain.value = 0.85; verb.connect(wet); wet.connect(master);
  }
  function ramp(param, to, secs) {
    var t = ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.linearRampToValueAtTime(to, t + secs);
  }

  function buildVoice(name) {
    var T = THEMES[name] || THEMES.cosmic, v = { stop: [], timer: null, T: T };
    var filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = T.cut; filt.Q.value = 0.7;
    var pad = ctx.createGain(); pad.gain.value = 0.13;   /* the continuous hum: pulled well back so the bells lead (owner mix notes) */
    filt.connect(pad); pad.connect(master); pad.connect(verb);   /* dry + wet */
    [1, 1.5, 2].forEach(function (mult, i) {                       /* root, fifth, octave, softly detuned */
      var o = ctx.createOscillator(); o.type = T.wave; o.frequency.value = T.root * mult; o.detune.value = (i - 1) * T.det;
      var g = ctx.createGain(); g.gain.value = i === 0 ? 0.5 : 0.28;
      o.connect(g); g.connect(filt); o.start(); v.stop.push(o);
    });
    var lfo = ctx.createOscillator(); lfo.frequency.value = T.wash;   /* slow filter sweep */
    var lg = ctx.createGain(); lg.gain.value = T.cut * 0.4; lfo.connect(lg); lg.connect(filt.frequency); lfo.start(); v.stop.push(lfo);
    var br = ctx.createOscillator(); br.frequency.value = 0.07;       /* gentle volume breathing */
    var bg = ctx.createGain(); bg.gain.value = 0.03; br.connect(bg); bg.connect(pad.gain); br.start(); v.stop.push(br);
    if (T.waves) {                                                   /* tide: a slow noise wash like surf */
      var ns = ctx.createBufferSource(); ns.buffer = noiseBuffer(3, false); ns.loop = true;
      var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 480; bp.Q.value = 0.6;
      var wgain = ctx.createGain(); wgain.gain.value = 0.06;
      ns.connect(bp); bp.connect(wgain); wgain.connect(verb); wgain.connect(master);
      var swell = ctx.createOscillator(); swell.frequency.value = 0.08; var sg = ctx.createGain(); sg.gain.value = 0.05;
      swell.connect(sg); sg.connect(wgain.gain); swell.start(); ns.start(); v.stop.push(ns); v.stop.push(swell);
    }
    scheduleBell(v);
    return v;
  }
  function ping(T) {
    var semi = T.scale[Math.floor(Math.random() * T.scale.length)], oct = Math.random() < 0.5 ? 4 : 2;
    var f = T.root * oct * Math.pow(2, semi / 12);
    var o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f;
    var g = ctx.createGain(); g.gain.value = 0; o.connect(g); g.connect(master); g.connect(verb);
    var t = ctx.currentTime;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(T.bell, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
    o.start(t); o.stop(t + 3.6);
  }
  function scheduleBell(v) {
    v.timer = setTimeout(function () {
      if (on && voice === v && ctx && ctx.state === "running") { try { ping(v.T); } catch (e) {} }
      if (voice === v) scheduleBell(v);
    }, (2 + Math.random() * 3.5) * 1000);   /* chime more often (was 4-11s) so the bells carry it (the owner) */
  }
  function teardown(v) {
    if (!v) return;
    if (v.timer) clearTimeout(v.timer);
    v.stop.forEach(function (o) { try { o.stop(); } catch (e) {} try { o.disconnect(); } catch (e) {} });
  }

  /* swell in from silence (the owner 2026-07-09: the old 2s LINEAR ramp still hit
     audible level almost instantly, so pressing Sound felt jarring). An EXPONENTIAL
     ramp spends most of its time quiet then blooms; scheduled only after the
     context has actually resumed so the first samples can't pop. */
  function fadeIn() {
    var t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(0.0001, t);              /* exponential can't start at 0 */
    master.gain.exponentialRampToValueAtTime(0.10, t + 4);
  }
  function start() {
    ensure();
    voice = buildVoice(theme());
    on = true; persist(); render();
    window.smTrack && smTrack("audio_on");
    if (ctx.state === "suspended") {
      var p = ctx.resume();
      if (p && p.then) p.then(fadeIn, function () {}); else fadeIn();
    } else fadeIn();
  }
  function stop() {
    on = false; persist(); render();
    window.smTrack && smTrack("audio_off");
    if (!ctx) return;
    var v = voice; voice = null;
    ramp(master.gain, 0, 1.2);
    setTimeout(function () { teardown(v); }, 1400);
  }
  function persist() { try { localStorage.setItem("sm_audio", on ? "1" : "0"); } catch (e) {} }
  function render() {
    if (!btn) return;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.classList.toggle("on", on);
    /* label stays "Sound" — the glow/pulse carries the on-state. "Sound on" grew the
       pill and shoved the side column into the wordmark on narrow phones (tester
       screenshot 2026-07-09). */
    btn.setAttribute("aria-label", on ? "Ambient sound on. Tap to turn off" : "Ambient sound");
  }

  /* re-tune on a theme switch (only while playing); brief overlap crossfades cleanly */
  document.addEventListener("sm:theme", function () {
    if (!on || !ctx) return;
    var old = voice; voice = buildVoice(theme());
    setTimeout(function () { teardown(old); }, 250);
  });
  /* pause the engine when the tab/app is hidden, resume when back (battery) */
  document.addEventListener("visibilitychange", function () {
    if (!ctx || !on) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  function init() {
    btn = document.getElementById("audio");
    if (!btn) return;
    if (!AC) return;               /* no Web Audio -> leave the button hidden */
    btn.hidden = false;
    btn.addEventListener("click", function () { on ? stop() : start(); });
    render();                       /* always starts OFF: audio may only begin on a user tap */
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.SMAudio = { toggle: function () { on ? stop() : start(); }, isOn: function () { return on; },
    gainForTest: function () { return master ? master.gain.value : 0; } };   /* lets the smoke assert the fade-in starts quiet */
})();
