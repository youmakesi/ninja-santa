/* audio.js — Sound: the Sinfinite WebAudio graph grafted onto the runner.
   EVERY sound (playlist music + jump/land SFX) goes through ONE <audio>
   element (crossOrigin="anonymous", so streamed tracks can be taped) into a
   lowpass filter and a music gain, then a single master gain feeding:
     • audioCtx.destination          — the speakers
     • an analyser (via a silent leg) — the 0-120 Hz bass value + beat flux
     • a MediaStreamAudioDestination — the recorder's audio track
   A track change only swaps the src of that same element, so the graph never
   disconnects and recordings keep the music running across track changes.
   (The radio graft's hiss bed / station routing is dropped: the rooftop
   lounge has no dial, so a locked track simply plays at full quality.) */

const Sound = (function () {
  const el = new Audio();
  el.preload = "auto";
  el.crossOrigin = "anonymous";

  const A = {
    el: el, ctx: null, ready: false, lp: null, musicGain: null, master: null,
    analyser: null, streamDest: null, data: null, sink: null,
    bass: 0, bassFast: 0, energy: 0, lastBeat: -9, vol: 0.85, muted: false,
    prevData: null, flux: 0, fluxSlow: 0, beats: 0, sfxOn: false
  };

  function init() {
    if (A.ready) return true;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    try {
      A.ctx = new C();
      const src = A.ctx.createMediaElementSource(el);
      A.lp = A.ctx.createBiquadFilter();
      A.lp.type = "lowpass"; A.lp.frequency.value = 20000; A.lp.Q.value = 0.7;
      A.musicGain = A.ctx.createGain(); A.musicGain.gain.value = 1;
      A.master = A.ctx.createGain(); A.master.gain.value = A.muted ? 0 : A.vol;
      A.analyser = A.ctx.createAnalyser();
      A.analyser.fftSize = 2048; A.analyser.smoothingTimeConstant = 0.68;
      A.sink = A.ctx.createGain(); A.sink.gain.value = 0;      // silent leg: keeps the analyser in the pulled graph
      src.connect(A.lp); A.lp.connect(A.musicGain); A.musicGain.connect(A.master);
      A.master.connect(A.ctx.destination);                     // 1) speakers
      A.master.connect(A.analyser);                            // 2) analysis tap
      A.analyser.connect(A.sink); A.sink.connect(A.ctx.destination);
      try {
        A.streamDest = A.ctx.createMediaStreamDestination();  // 3) recorder input
        A.master.connect(A.streamDest);
      } catch (e) { A.streamDest = null; }
      A.data = new Uint8Array(A.analyser.frequencyBinCount);
      A.prevData = new Uint8Array(A.analyser.frequencyBinCount);
      A.ready = true;
      return true;
    } catch (e) {
      A.ready = false;
      return false;
    }
  }

  function resume() {
    if (!A.ready) init();
    if (A.ctx && A.ctx.state === "suspended") { try { A.ctx.resume(); } catch (e) { } }
  }

  function play() {
    init(); resume();
    try {
      const p = el.play();
      if (p && p.catch) p.catch(function () { });
      return p;
    } catch (e) { return null; }
  }
  function pause() { try { el.pause(); } catch (e) { } }

  function applyVol() {
    if (!A.ready) return;
    const v = A.muted ? 0 : A.vol;
    try { A.master.gain.setTargetAtTime(v, A.ctx.currentTime, 0.03); } catch (e) { A.master.gain.value = v; }
  }
  function setVolume(v) { A.vol = clamp(v, 0, 1); applyVol(); }
  function setMuted(m) { A.muted = !!m; applyVol(); }

  /* Synthesized jump/land blips, routed through the master gain so they are
     heard AND land on the recorder's track (and feed the analyser tap). */
  function sfx(freqStart, freqEnd, dur, type, vol) {
    if (!A.sfxOn) return;
    if (!A.ready && !init()) return;
    resume();
    try {
      const ac = A.ctx, now = ac.currentTime;
      const osc = ac.createOscillator(), g = ac.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
      g.gain.setValueAtTime(vol == null ? 0.065 : vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.02);
      osc.connect(g); g.connect(A.master);
      osc.start(now); osc.stop(now + dur + 0.03);
    } catch (e) { }
  }
  function setSfxOn(on) {
    A.sfxOn = !!on;
    if (A.sfxOn) { init(); resume(); }
  }

  /* Called once per frame: returns the smoothed LOW-BAND bass value (the FFT
     bins at 0-120 Hz, 0..1) the runner pulses its moon/lights/scarf with,
     plus a spectral-flux beat flag over the low ~500 Hz (kicks/snares). */
  function read(now) {
    if (!A.ready || !A.ctx || !A.analyser) return { energy: 0, bass: 0, bassFast: 0, beat: false };
    /* a suspended context (OS interruption, fullscreen switch) silences the
       song even though the element keeps "playing" — keep nudging it awake */
    if (A.ctx.state === "suspended" && !el.paused && (A._rc = (A._rc || 0) + 1) % 30 === 0) {
      try { const p = A.ctx.resume(); if (p && p.catch) p.catch(function () { }); } catch (e) { }
    }
    A.analyser.getByteFrequencyData(A.data);
    /* Stall watchdog: play() issued during the first buffering moments can
       leave the element "playing" at readyState 0 forever (seen on fresh
       loads). If that persists ~4 s, reload the src once and play again. */
    if (!el.paused && el.readyState < 2) {
      A._stall = (A._stall || 0) + 1;
      if (A._stall > 240) {
        A._stall = 0;
        try { el.load(); const pp = el.play(); if (pp && pp.catch) pp.catch(function () { }); } catch (e) { }
      }
    } else {
      A._stall = 0;
    }
    const binHz = A.ctx.sampleRate / A.analyser.fftSize;
    const bassBins = Math.max(1, Math.floor(120 / binHz));    // bins 1..bassBins ≈ 0-120 Hz
    let s = 0;
    for (let i = 1; i <= bassBins; i++) s += A.data[i];
    const raw = s / (bassBins * 255);
    const playing = !el.paused && !el.ended && el.readyState >= 2;
    const target = playing ? raw : 0;
    A.bassFast += (target - A.bassFast) * 0.5;
    A.bass += (target - A.bass) * 0.2;
    A.energy += (clamp(A.bass * 1.5, 0, 1) - A.energy) * 0.09;

    const fluxBins = Math.min(A.data.length - 1, Math.max(24, Math.floor(500 / binHz)));
    let fluxSum = 0;
    for (let i = 1; i <= fluxBins; i++) {
      const d = A.data[i] - A.prevData[i];
      if (d > 0) fluxSum += d;
      A.prevData[i] = A.data[i];
    }
    const flux = fluxSum / (fluxBins * 255);
    A.flux += (flux - A.flux) * 0.4;
    A.fluxSlow += (A.flux - A.fluxSlow) * 0.012;
    let beat = false;
    if (playing && A.flux > 0.03 && A.flux > A.fluxSlow * 1.5 + 0.011 && now - A.lastBeat > 0.2) {
      beat = true;
      A.lastBeat = now;
      A.beats++;
    }
    return { energy: clamp(A.energy, 0, 1), bass: clamp(A.bass, 0, 1), bassFast: clamp(A.bassFast, 0, 1), beat: beat };
  }

  /* The recorder's audio input: the MediaStreamAudioDestination hung off the
     master gain. Lazily created/resumed so a recording taken right after a
     reload still gets sound. */
  function stream() {
    if (!A.ready) init();
    if (A.ctx && A.ctx.state === "suspended") { try { A.ctx.resume(); } catch (e) { } }
    if (A.ready && A.ctx && A.master && !A.streamDest) {
      try {
        A.streamDest = A.ctx.createMediaStreamDestination();
        A.master.connect(A.streamDest);
      } catch (e) { A.streamDest = null; }
    }
    return A.streamDest ? A.streamDest.stream : null;
  }

  return {
    el: el, state: A, init: init, resume: resume, play: play, pause: pause,
    setVolume: setVolume, setMuted: setMuted, setSfxOn: setSfxOn, sfx: sfx,
    read: read, stream: stream,
    isPlaying: function () { return !el.paused && !el.ended; }
  };
})();
