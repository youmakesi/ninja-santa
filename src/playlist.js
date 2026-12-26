/* playlist.js — the Sinfinite playlist loader grafted onto the runner.
   Add audio files from this device (picker or drag-and-drop), reorder,
   remove, tap a row to play it, relink a missing file. Visitor audio files
   are kept in IndexedDB through the kv-plugin (root.kv.rooftopTracks), so a
   playlist built today is still here tomorrow; titles/durations/order live
   in localStorage. The seeded tape is 15 tracks: the three new spatial
   binaural masters at #1-3 (shipped in src/assets/audio/), then the
   twelve-track tape at #4-15 streamed from the artist's host
   (youmakesi.github.io/sinfinite).
   Nothing the visitor adds leaves the device. */

const LocalTracks = (function () {
  let folder = null, tried = false;
  function f() {
    if (folder || tried) return folder;
    tried = true;
    try {
      const k = (typeof kv !== "undefined" && kv) ? kv : (typeof root !== "undefined" && root && root.kv ? root.kv : null);
      if (k) folder = k.rooftopTracks;
    } catch (e) { folder = null; }
    return folder;
  }
  function load(key) {
    const fl = f();
    if (!fl || !key) return Promise.resolve(null);
    try {
      return Promise.resolve(fl.get(key)).then(function (v) { return v || null; }, function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function put(key, blob) {
    const fl = f();
    if (!fl) return Promise.resolve(false);
    try {
      return Promise.resolve(fl.set(key, blob)).then(function () { return true; }, function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }
  function del(key) {
    const fl = f();
    if (!fl || !key) return Promise.resolve();
    try { return Promise.resolve(fl.delete(key)).then(function () { }, function () { }); }
    catch (e) { return Promise.resolve(); }
  }
  return { load: load, put: put, del: del, available: function () { return !!f(); } };
})();

const Playlist = (function () {
  const LS_KEY = "rooftop_cadence_playlist_v1";
  const TAPE_BASE = "https://youmakesi.github.io/sinfinite/src/assets/audio/";
  const SEEDS = [
    /* #1-3: the new spatial binaural masters, shipped with the generator */
    { id: "seed-rooftop", name: "Roof Top Cadence", src: "src/assets/audio/rooftop-cadence.mp3" },
    { id: "seed-toe", name: "Toe to Toe", src: "src/assets/audio/toe-to-toe.mp3" },
    { id: "seed-hat", name: "Hat Tricks", src: "src/assets/audio/hat-tricks.mp3" },
    /* #4-15: the twelve-track tape, streamed from the artist's host */
    { id: "tape-50blunts", name: "50 Blunts of Smoke", src: TAPE_BASE + "50-blunts-of-smoke.mp3" },
    { id: "tape-assbackwards", name: "Ass Backwards", src: TAPE_BASE + "ass-backwards.mp3" },
    { id: "tape-blackice", name: "Black Ice", src: TAPE_BASE + "black-ice.mp3" },
    { id: "tape-blicky", name: "Blicky", src: TAPE_BASE + "blicky.mp3" },
    { id: "tape-bodyfog", name: "Body in the Fog", src: TAPE_BASE + "body-in-the-fog.mp3" },
    { id: "tape-crazyremix", name: "Crazy Remix", src: TAPE_BASE + "crazy-remix_mastered.mp3" },
    { id: "tape-dontlookback", name: "Don't Look Back", src: TAPE_BASE + "dont-look-back.mp3" },
    { id: "tape-fillblank", name: "Fill in the Blank", src: TAPE_BASE + "fill_in_the_blank_Mastered.mp3" },
    { id: "tape-heregin", name: "Here I Go with Gin", src: TAPE_BASE + "here-i-go-with-gin.mp3" },
    { id: "tape-pesscripts", name: "Pessimistic Flipping Scripts", src: TAPE_BASE + "pessimistic-flipping-scripts.mp3" },
    { id: "tape-waitwhat", name: "Wait Wait What What", src: TAPE_BASE + "wait-wait-what-what.mp3" },
    { id: "tape-whatsup", name: "What's Up", src: TAPE_BASE + "whats-up.mp3" }
  ];

  const el = Sound.el;
  let tracks = [];          // {id,name,url,seeded,src,kvKey,dur,missing}
  let idx = -1;
  let shuffle = false, loopOne = false;
  let isSeeking = false, pendingRelink = -1;
  let holdAdvance = false, pendingAdvance = false;
  let wired = false;

  const $id = (id) => document.getElementById(id);

  function persist() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        tracks: tracks.map(function (t) {
          return { id: t.id, name: t.name, seeded: !!t.seeded, src: t.src || null, kvKey: t.kvKey || null, dur: t.dur || 0 };
        }),
        idx: idx, shuffle: shuffle, loopOne: loopOne
      }));
    } catch (e) { }
  }
  function restoreMeta() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function probeDur(t) {
    if (!t.url || t.dur) return;
    const a = new Audio();
    a.preload = "metadata";
    a.crossOrigin = "anonymous";
    a.src = t.url;
    a.addEventListener("loadedmetadata", function () {
      if (isFinite(a.duration) && a.duration > 0) {
        t.dur = Math.round(a.duration);
        persist();
        render();
      }
    });
  }

  /* ------------------------------------------------------------ rendering */
  function render() {
    const list = $id("pl-list");
    const count = $id("pl-count");
    const title = $id("pl-track-title");
    const playBtn = $id("btn-play-track");
    if (count) count.textContent = tracks.length + " track" + (tracks.length === 1 ? "" : "s") + (LocalTracks.available() ? "" : " · session only");
    if (!list) return;
    if (!tracks.length) {
      list.innerHTML = '<div class="pl-empty">Load local tracks to cruise or record along to your own music — or drop audio files anywhere.</div>';
      if (title) title.textContent = "No track loaded — add MP3, WAV, or M4A";
      if (playBtn) playBtn.textContent = "Play";
      return;
    }
    list.innerHTML = "";
    tracks.forEach(function (t, i) {
      const row = document.createElement("div");
      row.className = "pl-item" + (i === idx ? " playing" : "") + (t.missing ? " missing" : "");
      const name = document.createElement("span");
      name.className = "pl-item-name";
      name.textContent = (i + 1) + ". " + t.name + (t.missing ? " (missing — tap to re-attach)" : "");
      const dur = document.createElement("span");
      dur.className = "pl-dur";
      dur.textContent = t.dur ? fmtDur(t.dur) : "";
      row.appendChild(name);
      row.appendChild(dur);
      const up = document.createElement("button");
      up.type = "button"; up.className = "pl-mini"; up.textContent = "▲"; up.title = "Move up";
      up.addEventListener("click", function (e) { e.stopPropagation(); move(i, -1); });
      const dn = document.createElement("button");
      dn.type = "button"; dn.className = "pl-mini"; dn.textContent = "▼"; dn.title = "Move down";
      dn.addEventListener("click", function (e) { e.stopPropagation(); move(i, 1); });
      const rm = document.createElement("button");
      rm.type = "button"; rm.className = "pl-mini rm"; rm.textContent = "×"; rm.title = "Remove track";
      rm.addEventListener("click", function (e) { e.stopPropagation(); removeTrack(i); });
      row.appendChild(up); row.appendChild(dn); row.appendChild(rm);
      row.addEventListener("click", function () {
        if (t.missing) { relink(i); return; }
        if (i === idx && !el.paused) { el.pause(); render(); return; }
        loadAndPlay(i, true);
      });
      list.appendChild(row);
    });
    if (title) title.textContent = (idx >= 0 && tracks[idx]) ? tracks[idx].name : "Nothing playing";
    if (playBtn) playBtn.textContent = Sound.isPlaying() ? "Pause" : "Play";
    const sh = $id("btn-shuffle"), lp = $id("btn-loop");
    if (sh) { sh.classList.toggle("on", shuffle); sh.textContent = shuffle ? "Shuffle On" : "Shuffle"; }
    if (lp) { lp.classList.toggle("on", loopOne); lp.textContent = loopOne ? "Loop 1 On" : "Loop 1"; }
  }

  function note(msg) {
    const n = $id("pl-note");
    if (n) n.textContent = msg;
  }

  /* ------------------------------------------------------------- playback */
  function playCurrent() {
    Sound.init(); Sound.resume();
    const p = el.play();
    const done = function () { render(); };
    if (p && p.then) p.then(function () {
      done();
      /* fresh-load stall guard: still no data after 2.5 s → reload + play */
      setTimeout(function () {
        if (!el.paused && el.readyState < 2) {
          try { el.load(); const p2 = el.play(); if (p2 && p2.catch) p2.catch(function () { }); } catch (e) { }
        }
      }, 2500);
    }, function () { render(); toast("Tap Play to start the music.", 2600); });
    else done();
    return p;
  }

  function loadAndPlay(index, autoplay) {
    if (!tracks.length) return;
    idx = ((index % tracks.length) + tracks.length) % tracks.length;
    const t = tracks[idx];
    if (!t.url) { render(); return; }
    el.src = t.url;
    el.load();
    const seek = $id("pl-seek"); if (seek) seek.value = 0;
    const cur = $id("pl-cur-time"); if (cur) cur.textContent = "0:00";
    const durEl = $id("pl-dur-time"); if (durEl) durEl.textContent = t.dur ? fmtDur(t.dur) : "0:00";
    persist();
    if (autoplay) playCurrent();
    else render();
  }

  function togglePlay() {
    if (!tracks.length) { const inp = $id("audio-input"); if (inp) inp.click(); return; }
    if (idx < 0) { loadAndPlay(0, true); return; }
    if (el.paused) playCurrent();
    else { el.pause(); render(); }
  }

  function randomIdx() {
    if (tracks.length < 2) return idx;
    let n = idx;
    while (n === idx) n = Math.floor(Math.random() * tracks.length);
    return n;
  }

  function advance() {
    if (!tracks.length) return;
    if (loopOne && idx >= 0) {
      try { el.currentTime = 0; } catch (e) { }
      playCurrent();
      return;
    }
    loadAndPlay(shuffle ? randomIdx() : idx + 1, true);
  }

  /* The end-of-track advance waits while a recording tail is flushing, so
     the next track never bleeds into the clip (Sinfinite hold/release). */
  function releaseEndedAdvance() {
    if (!pendingAdvance) return;
    pendingAdvance = false;
    advance();
  }

  function removeTrack(i) {
    const t = tracks.splice(i, 1)[0];
    if (!t) return;
    if (t.url && t.url.indexOf("blob:") === 0) { try { URL.revokeObjectURL(t.url); } catch (e) { } }
    if (t.kvKey) LocalTracks.del(t.kvKey);
    if (!tracks.length) {
      el.pause();
      el.removeAttribute("src");
      idx = -1;
    } else if (i === idx) {
      const wasPlaying = Sound.isPlaying();
      loadAndPlay(i % tracks.length, wasPlaying);
      return;
    } else if (i < idx) {
      idx--;
    }
    persist();
    render();
  }

  function move(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= tracks.length) return;
    const t = tracks.splice(i, 1)[0];
    tracks.splice(j, 0, t);
    if (idx === i) idx = j;
    else if (idx === j) idx = i;
    persist();
    render();
  }

  /* ------------------------------------------------------------- adding */
  function addFiles(fileList) {
    const files = Array.from(fileList || []).filter(function (f) {
      return f.type.indexOf("audio/") === 0 || /\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(f.name);
    });
    if (!files.length) return;
    const wasEmpty = tracks.length === 0;
    let kept = false;
    files.forEach(function (f) {
      const id = "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      const t = {
        id: id, name: f.name.replace(/\.[^.]+$/, ""), seeded: false, src: null,
        kvKey: id, dur: 0, missing: false, url: URL.createObjectURL(f)
      };
      tracks.push(t);
      probeDur(t);
      LocalTracks.put(id, f).then(function (ok) { if (ok) kept = true; });
    });
    if (wasEmpty) loadAndPlay(0, false);
    persist();
    render();
    /* let the kv writes land, then report honestly whether they stuck */
    setTimeout(function () {
      toast("Added " + files.length + " track" + (files.length === 1 ? "" : "s") +
        (LocalTracks.available() ? " — kept on this device." : " (storage unavailable here — this session only)"), 2800);
    }, 60);
  }

  function relink(i) {
    pendingRelink = i;
    note("Choose the audio file for “" + tracks[i].name + "” to re-attach it.");
    const inp = $id("audio-input");
    if (inp) inp.click();
  }

  function attachRelinked(file) {
    const i = pendingRelink;
    pendingRelink = -1;
    if (i < 0 || !tracks[i] || !file) return;
    const t = tracks[i];
    if (t.url && t.url.indexOf("blob:") === 0) { try { URL.revokeObjectURL(t.url); } catch (e) { } }
    t.url = URL.createObjectURL(file);
    t.missing = false;
    t.dur = 0;
    probeDur(t);
    if (t.kvKey) LocalTracks.put(t.kvKey, file);
    persist();
    note("");
    loadAndPlay(i, true);
  }

  /* ------------------------------------------------------- seek-to-zero */
  /* Seek to 0 and mean it: settle on the 'seeked' event (sinfinite
     streaming.js -> finishSeek), 1500 ms fallback, canplay wait if bare. */
  function seekToZeroAwaited() {
    return new Promise(function (resolve) {
      let done = false;
      const fin = function () {
        if (done) return;
        done = true;
        try { el.removeEventListener("seeked", fin); } catch (e) { }
        resolve();
      };
      try { el.addEventListener("seeked", fin); } catch (e) { }
      setTimeout(fin, 1500);
      const wasZero = !el.currentTime;
      if (el.readyState >= 1) {
        try { el.currentTime = 0; } catch (e) { }
        if (wasZero) setTimeout(fin, 60);
      } else {
        const waitCan = function () {
          try { el.removeEventListener("canplay", waitCan); } catch (e) { }
          try { el.currentTime = 0; } catch (e) { }
        };
        try { el.addEventListener("canplay", waitCan); } catch (e) { }
        try { el.currentTime = 0; } catch (e) { }
        setTimeout(function () { if (!done) { try { el.currentTime = 0; } catch (e) { } } }, 800);
      }
    });
  }

  function hasPlayable() {
    return idx >= 0 && !!(tracks[idx] && tracks[idx].url && !tracks[idx].missing);
  }

  /* --------------------------------------------------------------- init */
  function init() {
    if (wired) return;
    wired = true;
    const meta = restoreMeta();
    const saved = (meta && meta.tracks) || [];
    shuffle = !!(meta && meta.shuffle);
    loopOne = !!(meta && meta.loopOne);
    idx = meta ? (meta.idx | 0) : -1;

    /* Seed order is canonical on every load (the Sinfinite refresh rule:
       the built-in tape always resets): the 15 seeded tracks first in
       SEEDS order (#1-3 the new masters), then the visitor's own tracks in
       their saved order. Durations saved for seeds are carried over. */
    const savedById = {};
    saved.forEach(function (m) { savedById[m.id] = m; });
    SEEDS.forEach(function (s) {
      const prev = savedById[s.id];
      tracks.push({
        id: s.id, name: s.name, seeded: true, src: s.src, kvKey: null,
        dur: prev ? (prev.dur || 0) : 0, missing: false, url: s.src
      });
    });
    saved.forEach(function (m) {
      if (m.seeded) return;
      tracks.push({
        id: m.id, name: m.name, seeded: false, src: null,
        kvKey: m.kvKey || null, dur: m.dur || 0, missing: false, url: null
      });
    });
    const savedIdxId = (meta && saved[meta.idx | 0]) ? saved[meta.idx | 0].id : null;
    idx = savedIdxId ? tracks.findIndex(function (t) { return t.id === savedIdxId; }) : 0;
    if (idx < 0) idx = tracks.length ? 0 : -1;

    /* resolve visitor blobs from IndexedDB (kv-plugin); duration probes
       are staggered so 15 metadata fetches don't land all at once */
    tracks.forEach(function (t, i) {
      if (t.url) { setTimeout(function () { probeDur(t); }, i * 250); return; }
      if (t.kvKey) {
        LocalTracks.load(t.kvKey).then(function (blob) {
          if (blob) { t.url = URL.createObjectURL(blob); t.missing = false; }
          else { t.missing = true; }
          probeDur(t);
          render();
        });
      } else if (t.src) {
        t.url = t.src;
        setTimeout(function () { probeDur(t); }, i * 250);
      } else {
        t.missing = true;
      }
    });

    if (tracks.length && tracks[idx] && tracks[idx].url) {
      el.src = tracks[idx].url;
      el.load();
    }
    persist();
    render();

    /* transport wiring */
    const on = function (id, fn) {
      const n = $id(id);
      if (n) n.addEventListener("click", function (e) { e.stopPropagation(); fn(e); });
    };
    on("btn-play-track", togglePlay);
    on("btn-prev", function () {
      if (el.currentTime > 3) { try { el.currentTime = 0; } catch (e) { } }
      else if (tracks.length) loadAndPlay(idx - 1, true);
    });
    on("btn-next", function () { if (tracks.length) loadAndPlay(shuffle ? randomIdx() : idx + 1, true); });
    on("btn-restart", function () {
      try { el.currentTime = 0; } catch (e) { }
      if (typeof Runner !== "undefined") Runner.resetWorld();
    });
    on("btn-shuffle", function () { shuffle = !shuffle; persist(); render(); });
    on("btn-loop", function () { loopOne = !loopOne; persist(); render(); });
    on("btn-add-audio", function () { const i = $id("audio-input"); if (i) i.click(); });
    on("btn-close-pl", function () {
      const p = $id("playlist-panel"); if (p) p.classList.remove("open");
      const b = $id("btn-playlist"); if (b) b.classList.remove("active");
    });
    on("btn-playlist", function () {
      const p = $id("playlist-panel");
      const b = $id("btn-playlist");
      if (p) { const open = p.classList.toggle("open"); if (b) b.classList.toggle("active", open); }
    });

    const vol = $id("pl-volume");
    if (vol) vol.addEventListener("input", function () { Sound.setVolume(Number(vol.value)); });
    const seek = $id("pl-seek");
    if (seek) {
      seek.addEventListener("input", function () { isSeeking = true; });
      seek.addEventListener("change", function () {
        if (isFinite(el.duration) && el.duration > 0) {
          try { el.currentTime = (Number(seek.value) / 100) * el.duration; } catch (e) { }
        }
        isSeeking = false;
      });
    }
    const fileInp = $id("audio-input");
    if (fileInp) fileInp.addEventListener("change", function (e) {
      if (pendingRelink >= 0) attachRelinked(e.target.files && e.target.files[0]);
      else addFiles(e.target.files);
      fileInp.value = "";
    });

    /* drag-and-drop anywhere on the stage */
    const stage = $id("stage");
    const panel = $id("playlist-panel");
    const dragIds = [stage, panel].filter(Boolean);
    dragIds.forEach(function (n) {
      n.addEventListener("dragover", function (e) { e.preventDefault(); n.classList.add("drag-over"); });
      n.addEventListener("dragleave", function (e) { if (!n.contains(e.relatedTarget)) n.classList.remove("drag-over"); });
      n.addEventListener("drop", function (e) {
        e.preventDefault();
        n.classList.remove("drag-over");
        if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
      });
    });

    el.addEventListener("ended", function () {
      if (holdAdvance) { pendingAdvance = true; return; }
      advance();
    });
    el.addEventListener("timeupdate", updateTransportUI);
    el.addEventListener("loadedmetadata", function () {
      const d = $id("pl-dur-time");
      if (d) d.textContent = fmtDur(el.duration);
      if (idx >= 0 && tracks[idx] && !tracks[idx].dur && isFinite(el.duration)) {
        tracks[idx].dur = Math.round(el.duration);
        persist();
      }
    });
    el.addEventListener("play", render);
    el.addEventListener("pause", render);
  }

  function updateTransportUI() {
    if (isSeeking) return;
    const cur = $id("pl-cur-time");
    const durEl = $id("pl-dur-time");
    const seek = $id("pl-seek");
    if (cur) cur.textContent = fmtTime2(el.currentTime);
    if (isFinite(el.duration) && el.duration > 0) {
      if (durEl) durEl.textContent = fmtTime2(el.duration);
      if (seek) seek.value = (el.currentTime / el.duration) * 100;
    }
  }
  function fmtTime2(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  return {
    init: init,
    render: render,
    loadAndPlay: loadAndPlay,
    togglePlay: togglePlay,
    playCurrent: playCurrent,
    addFiles: addFiles,
    removeTrack: removeTrack,
    move: move,
    seekToZeroAwaited: seekToZeroAwaited,
    hasPlayable: hasPlayable,
    releaseEndedAdvance: releaseEndedAdvance,
    setHoldAdvance: function (v) { holdAdvance = !!v; },
    isHoldingAdvance: function () { return holdAdvance; },
    restartTrack: function () { try { el.currentTime = 0; } catch (e) { } },
    state: {
      get tracks() { return tracks; },
      get idx() { return idx; },
      get shuffle() { return shuffle; },
      get loopOne() { return loopOne; },
      get current() { return idx >= 0 ? tracks[idx] : null; }
    }
  };
})();
