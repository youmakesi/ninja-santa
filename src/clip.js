/* clip.js — record the rooftop cruise to a video clip (MP4 where the browser
   can mux it, else WebM). The recorder lifecycle follows sinfinite's tested
   one-take flow (streaming.js -> ensureRecorder / startRecOnce /
   stopTakeSoon / saveTake), adapted from the SVG raster pipeline to the
   runner's live 16:9 <canvas>:

     MIME: sinfinite's candidate order ('video/mp4;codecs=avc1,mp4a.40.2',
           plain mp4, WebM vp9, plain webm), isTypeSupported alone.
           8 Mbps video / 128 kbps audio. MP4 defragmented to fast-start;
           WebM duration-patched (patchers below, transplanted verbatim).

     RECORDER: built once from canvas.captureStream(0) (manual pump) +
           Sound.stream()'s audio track, REUSED across takes; rebuilt only
           when the export resolution changed or its audio track vanished.

     START: pause the song → fresh run (Runner.resetWorld) → seek awaited
           to 0:00 → play() promise awaited → one real frame rendered →
           recorder.start() (no timeslice). Rejected play cancels cleanly.

     END: track end / mid-take pause does NOT stop instantly — stopTakeSoon
           polls the analyser and stops ~1.2 s after the intended audio
           goes silent (requestData first); the playlist auto-advance is
           HELD during the tail and released after save. Manual REC stop
           saves immediately. 600 s hard cap.

     VIDEO: the live canvas is drawn by the runner every rAF; after each
           render Clip.frameRendered() pumps captureStream(0) via
           requestFrame(), so unique frames keep real timestamps. */

const Clip = (function () {
  const MAX_SEC = 600;
  const HIGH_MP4 = "video/mp4;codecs=avc1,mp4a.40.2";
  const RES = { "720p": { w: 1280, h: 720, tag: "1280x720" }, "1080p": { w: 1920, h: 1080, tag: "1920x1080" }, "720x1280": { w: 720, h: 1280, tag: "720x1280" }, "1080x1920": { w: 1080, h: 1920, tag: "1080x1920" } };

  let rec = null, stream = null, mime = "", builtRes = "";
  let capTrack = null, manualPump = false;
  let chunks = [], chunkBytes = 0, frames = 0, t0 = 0, takeStartMs = 0;
  let creating = false, recStarting = false, awaitSeek = false;
  let silentTake = false, stopping = false, stoppedEarly = false;
  let pendingAdvance = false, tailIv = null, tailSafety = null, tdBuf = null;
  let pendingFinishCb = null;
  let lastDataReq = 0, lastBadgeSec = -1;
  let recorderError = "";

  const $id = (id) => document.getElementById(id);
  const el = () => Sound.el;

  function supported() {
    const c = $id("scene");
    return !!(window.MediaRecorder && c && c.captureStream && window.Blob && window.URL);
  }
  function mimeOk(t) {
    try { return !!(window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)); }
    catch (e) { return false; }
  }
  /* sinfinite streaming.js -> pickTakeMime, verbatim candidate order */
  function pickTakeMime() {
    const cands = [HIGH_MP4, "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];
    for (let i = 0; i < cands.length; i++) if (mimeOk(cands[i])) return cands[i];
    return "";
  }
  function extFor(type) { return /mp4/i.test(String(type || "")) ? ".mp4" : ".webm"; }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "clip"; }
  function stamp() {
    const d = new Date();
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + "-" + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  }
  function curRes() { return (typeof Runner !== "undefined" && Runner.getExportRes) ? Runner.getExportRes() : "720p"; }

  /* ------------------------------------------------------------------ badge */
  function badge(sec) {
    const t = $id("recBadgeTxt");
    const _cv = $id("scene");
    const resTag = _cv ? (_cv.width + "x" + _cv.height) : "1280x720";
    if (t) t.textContent = "REC " + fmtDur(sec) + " · " + resTag + " · " + frames + "f · " + (chunkBytes / 1048576).toFixed(1) + " MB";
    const f = $id("recProgressFill");
    if (f) {
      const dur = (el().duration && isFinite(el().duration)) ? el().duration : MAX_SEC;
      f.style.width = Math.min(100, (sec / dur) * 100).toFixed(1) + "%";
    }
  }
  function showBadge(on) {
    const rb = $id("recBadge");
    if (rb) rb.classList.toggle("visible", !!on);
    const b = $id("btn-record");
    if (b) b.classList.toggle("recording", !!on);
    const lbl = $id("rec-label");
    if (lbl && !on) { const _c2 = $id("scene"); lbl.textContent = (_c2 && _c2.height > _c2.width) ? "Record 9:16" : "Record 16:9"; }
    const stage = $id("stage");
    if (stage) stage.classList.toggle("clean-rec", !!on);
  }

  /* --------------------------------------------------------------- recorder */
  function ensureRecorder() {
    recorderError = "";
    const _cv3 = $id("scene");
    const res = _cv3 ? (_cv3.width + "x" + _cv3.height) : curRes();
    const canvas = $id("scene");
    if (!canvas) { recorderError = "no canvas"; return false; }
    if (rec) {
      if (builtRes !== res) { rec = null; stream = null; }
      else {
        try {
          if (rec.state === "inactive") {
            const s = rec.stream;
            const audioStream = Sound.stream();
            if (audioStream && !(s && s.getAudioTracks && s.getAudioTracks().length)) rec = null;
          }
        } catch (e) { }
        if (rec) return true;
      }
    }
    try {
      /* manual pumping: every rendered frame is stamped at its real time
         instead of a 60 fps sampler duplicating irregular renders */
      try { stream = canvas.captureStream(0); manualPump = true; }
      catch (e0) { stream = canvas.captureStream(60); manualPump = false; }
      capTrack = stream.getVideoTracks()[0] || null;
      const audio = Sound.stream();
      if (audio) {
        const at = audio.getAudioTracks();
        for (let i = 0; i < at.length; i++) stream.addTrack(at[i]);
      }
    } catch (e) {
      recorderError = "canvas capture failed" + (e && (e.name || e.message) ? " (" + [e.name, e.message].filter(Boolean).join(": ") + ")" : "");
      try { console.error("canvas capture failed", e && e.name, e && e.message, e); } catch (logErr) { }
      return false;
    }
    if (!stream.getVideoTracks().length) { recorderError = "no video track"; return false; }
    const type = pickTakeMime();
    try {
      const opts = { videoBitsPerSecond: 8000000, audioBitsPerSecond: 128000 };
      if (type) opts.mimeType = type;
      rec = new MediaRecorder(stream, opts);
    } catch (e) {
      rec = null;
      recorderError = "the recorder wouldn't start (" + ((e && e.name) || "blocked") + ")";
      return false;
    }
    mime = rec.mimeType || type || "";
    builtRes = res;
    rec.ondataavailable = function (e) {
      if (e.data && e.data.size) { chunks.push(e.data); chunkBytes += e.data.size; }
    };
    rec.onerror = function () {
      stoppedEarly = true;
      try { if (rec && rec.state === "recording") rec.stop(); } catch (e) { }
    };
    rec.onstop = onStopped;
    return true;
  }

  function pumpFrame() {
    if (manualPump && capTrack && capTrack.requestFrame) {
      try { capTrack.requestFrame(); } catch (e) { }
    }
  }

  /* called by the runner after every rendered frame */
  function frameRendered() {
    if (!rec || rec.state !== "recording") return;
    frames++;
    pumpFrame();
    const now = performance.now();
    const sec = (now - t0) / 1000;
    if (Math.floor(sec) !== lastBadgeSec) {
      lastBadgeSec = Math.floor(sec);
      badge(sec);
      const lbl = $id("rec-label");
      if (lbl) lbl.textContent = "Stop · " + fmtDur(sec);
    }
    if (now - lastDataReq > 2000) { lastDataReq = now; try { rec.requestData(); } catch (e) { } }
    if (sec >= MAX_SEC) manualStop();
  }

  /* -------------------------------------------------------------- tail stop */
  function clearTail() {
    if (tailIv) { clearInterval(tailIv); tailIv = null; }
    if (tailSafety) { clearTimeout(tailSafety); tailSafety = null; }
  }
  /* sinfinite streaming.js -> stopTakeSoon: the intended audio has stopped
     (track end / pause), but the recorder keeps running until ~1.2 s of
     analyser silence has passed, flushing the encoder tail instead of
     chopping it. Any real signal resets the silence clock. 120 s safety. */
  function stopTakeSoon() {
    if (!rec || rec.state !== "recording" || tailIv) return;
    let t0s = performance.now();
    tailIv = setInterval(function () {
      try {
        const an = Sound.state.analyser;
        if (an) {
          if (!tdBuf || tdBuf.length !== an.fftSize) tdBuf = new Uint8Array(an.fftSize);
          an.getByteTimeDomainData(tdBuf);
          let pks = 0;
          for (let i = 0; i < tdBuf.length; i += 9) {
            const v = Math.abs(tdBuf[i] - 128) / 128;
            if (v > pks) pks = v;
          }
          if (pks > 0.03) t0s = performance.now();
        }
      } catch (e) { }
      if (performance.now() - t0s > 1200) {
        clearTail();
        try { rec.requestData(); } catch (e) { }
        try { if (rec && rec.state === "recording") rec.stop(); } catch (e) { }
      }
    }, 150);
    tailSafety = setTimeout(function () {
      tailSafety = null;
      clearTail();
      try { if (rec) rec.requestData(); } catch (e) { }
      try { if (rec && rec.state === "recording") rec.stop(); } catch (e) { }
    }, 120000);
  }

  function manualStop() {
    if (!rec || rec.state !== "recording") return;
    clearTail();
    stoppedEarly = true;
    stopping = true;
    try { rec.requestData(); } catch (e) { }
    try { rec.stop(); } catch (e) { stopping = false; }
    try { if (!el().paused) el().pause(); } catch (e) { }
  }

  /* Mode-switch finish: stop the recorder WITHOUT pausing the song, and
     run cb only after the take blob is patched and its download click has
     fired -- so the canvas is resized only after the file is saved. */
  function finishPending() {
    const cb = pendingFinishCb;
    pendingFinishCb = null;
    if (cb) { try { cb(); } catch (e) { } }
  }
  function stopForModeSwitch(cb) {
    if (cb) pendingFinishCb = cb;
    if (rec && rec.state === "recording") {
      clearTail();
      stoppedEarly = true;
      stopping = true;
      try { rec.requestData(); } catch (e) { }
      try { rec.stop(); } catch (e) { stopping = false; finishPending(); return; }
      setTimeout(function () { finishPending(); }, 120000);
      return;
    }
    if (creating) {
      creating = false;
      awaitSeek = false;
      clearTail();
      showBadge(false);
      Playlist.setHoldAdvance(false);
      finishPending();
      return;
    }
    finishPending();
  }

  function cancelStart() {
    creating = false;
    awaitSeek = false;
    clearTail();
    showBadge(false);
    Playlist.setHoldAdvance(false);
    try { if (!el().paused) el().pause(); } catch (e) { }
    toast("Recording cancelled — nothing was recorded.", 2200);
  }
  let songWasPlaying = false;
  function resumeSongAfterRecordFail() {
    try {
      const media = el();
      if (!media || silentTake || !songWasPlaying) return;
      if (media.paused && !media.ended && Playlist.hasPlayable()) {
        const pr = media.play();
        if (pr && pr.catch) pr.catch(function () { });
      }
    } catch (e) { }
  }

  function failStart(err) {
    creating = false;
    awaitSeek = false;
    clearTail();
    showBadge(false);
    Playlist.setHoldAdvance(false);
    if (rec && rec.state === "recording") {
      stopping = true;
      try { rec.stop(); } catch (e) { }
    }
    try { console.error("recording start failed", err && err.name, err && err.message, err); } catch (logErr) { }
    resumeSongAfterRecordFail();
    const nm = (err && err.name) || "";
    toast(nm === "NotAllowedError"
      ? "The song wouldn’t play — tap Play first, then Record again."
      : "The song wouldn’t play" + (nm ? " (" + nm + ")" : "") + " — tap Record again.", 3600);
  }

  /* sinfinite streaming.js -> startRecOnce: the recorder starts only once
     playback is really running, with one real frame already on the canvas. */
  async function startRecOnce() {
    if (recStarting) return false;
    if (!creating || !rec || rec.state !== "inactive") return false;
    if (!silentTake && el().paused && !el().ended) return false;   // 'play' backstop retries
    recStarting = true;
    try {
      chunks = []; chunkBytes = 0; frames = 0; lastBadgeSec = -1;
      clearTail();
      if (typeof Runner !== "undefined") Runner.renderFrameOnce();
      pumpFrame();
      if (!creating || !rec || rec.state !== "inactive") return false;
      takeStartMs = Date.now();
      try { rec.start(); } catch (e) {   // sinfinite: start() with no timeslice
        creating = false;
        showBadge(false);
        try { console.error("recorder start failed", e && e.name, e && e.message, e); } catch (logErr) { }
        toast("Could not start recording" + (e && (e.name || e.message) ? " (" + [e.name, e.message].filter(Boolean).join(": ") + ")" : "") + ".", 2400);
        resumeSongAfterRecordFail();
        return false;
      }
      t0 = performance.now();
      lastDataReq = t0;
      showBadge(true);
      badge(0);
      toast(silentTake
        ? "Recording silently — tap Record to stop."
        : "Recording from 0:00 — ends when the track does (tap Record to stop early).", 3400);
      return true;
    } finally { recStarting = false; }
  }

  async function start() {
    if (creating || (rec && rec.state === "recording")) return false;
    if (!supported()) { toast("Recording isn’t supported in this browser.", 2800); return false; }
    creating = true;
    stoppedEarly = false;
    stopping = false;
    pendingAdvance = false;
    clearTail();
    silentTake = !Playlist.hasPlayable();
    showBadge(true);
    const bt = $id("recBadgeTxt");
    if (bt) bt.textContent = "REC · starting…";
    Sound.init(); Sound.resume();
    try { el().loop = false; } catch (e) { }
    /* Pause first (sinfinite): a clean seek + play. */
    awaitSeek = true;
    try { songWasPlaying = !el().paused && !el().ended; } catch (e) { songWasPlaying = false; }
    try { if (!el().paused) el().pause(); } catch (e) { }
    if (!ensureRecorder()) {
      creating = false;
      awaitSeek = false;
      showBadge(false);
      toast("Recording isn’t supported in this browser" + (recorderError ? " — " + recorderError : "") + ".", 3000);
      resumeSongAfterRecordFail();
      return false;
    }
    /* A take is always a fresh run. */
    try { if (typeof Runner !== "undefined") Runner.resetWorld(); } catch (e) { }
    if (silentTake) {
      awaitSeek = false;
      return await startRecOnce();
    }
    Playlist.setHoldAdvance(true);
    await Playlist.seekToZeroAwaited();
    if (!creating) { awaitSeek = false; Playlist.setHoldAdvance(false); return false; }
    awaitSeek = false;
    let pr = null;
    try { pr = el().play(); } catch (e) { failStart(e); Playlist.setHoldAdvance(false); return false; }
    if (pr && pr.then) {
      try { await pr; } catch (err) { failStart(err); Playlist.setHoldAdvance(false); return false; }
    }
    if (!creating) return false;
    /* Fresh-load hardening: pause+seek during early buffering can leave the
       element stalled at readyState 0 even though play() resolved. Nudge a
       reload and wait for real data before the recorder starts. */
    if (!silentTake && el().readyState < 2) {
      try { el().load(); } catch (e) { }
      await new Promise(function (res) {
        let done = false;
        const fin = function () { if (!done) { done = true; res(); } };
        const timer = setTimeout(fin, 2500);
        try {
          el().addEventListener("canplay", function () { clearTimeout(timer); fin(); }, { once: true });
          const p2 = el().play();
          if (p2 && p2.catch) p2.catch(function () { });
        } catch (e) { clearTimeout(timer); fin(); }
      });
      if (!creating) return false;
    }
    return await startRecOnce();
  }

  function stop() {
    if (rec && rec.state === "recording") { manualStop(); return; }
    if (creating) cancelStart();
  }

  /* ---- duration patchers (transplanted verbatim from the Sinfinite
     recorder graft: WebM Duration splice + MP4 defrag to fast-start) ---- */
  function readVint(u, p) {
    let len = 1, mask = 0x80;
    while (len <= 8 && !(u[p] & mask)) { mask >>= 1; len++; }
    let val = u[p] & (0xFF >> len);
    for (let i = 1; i < len; i++) val = val * 256 + u[p + i];
    return { len: len, val: val };
  }
  function writeVint(val) {
    let l = 1;
    while (l < 8 && val >= Math.pow(2, 7 * l) - 1) l++;
    const out = new Uint8Array(l);
    let v = val;
    for (let i = l - 1; i >= 0; i--) { out[i] = v & 0xFF; v = Math.floor(v / 256); }
    out[0] |= (0x80 >> (l - 1));
    return out;
  }
  function patchWebmDuration(blob, ms) {
    if (!blob || !(ms > 0) || !blob.slice) return Promise.resolve(blob);
    const cut = Math.min(262144, blob.size);
    return blob.slice(0, cut).arrayBuffer().then(function (ab) {
      try {
        const head = new Uint8Array(ab);
        const find = function (pat) {
          for (let i = 0; i + pat.length <= head.length; i++) {
            let ok = true;
            for (let j = 0; j < pat.length; j++) if (head[i + j] !== pat[j]) { ok = false; break; }
            if (ok) return i;
          }
          return -1;
        };
        const info = find([0x15, 0x49, 0xA9, 0x66]);          // Segment > Info
        if (info < 0) return blob;
        const sz = readVint(head, info + 4);
        const cs = info + 4 + sz.len, ce = cs + sz.val;
        const tail = blob.slice(cut);
        for (let i = cs; i + 6 < ce; i++) {                   // pin TimecodeScale to 1 ms so "ms" is right
          if (head[i] === 0x2A && head[i + 1] === 0xD7 && head[i + 2] === 0xB1 && head[i + 3] === 0x83) {
            head[i + 4] = 0x0F; head[i + 5] = 0x42; head[i + 6] = 0x40;
            break;
          }
        }
        for (let i = cs; i + 4 < ce; i++) {                   // Duration already there? overwrite it
          if (head[i] === 0x44 && head[i + 1] === 0x89) {
            const l = readVint(head, i + 2);
            if (l.len === 1 && l.val === 4) { new DataView(head.buffer).setFloat32(i + 3, ms, false); return new Blob([head, tail], { type: "video/webm" }); }
            if (l.len === 1 && l.val === 8) { new DataView(head.buffer).setFloat64(i + 3, ms, false); return new Blob([head, tail], { type: "video/webm" }); }
          }
        }
        const dur = new Uint8Array(11);                       // 0x4489 + 8-byte float (Duration, ms)
        dur[0] = 0x44; dur[1] = 0x89; dur[2] = 0x88;
        new DataView(dur.buffer).setFloat64(3, ms, false);
        const newSz = writeVint(sz.val + 11);
        return new Blob([head.slice(0, info + 4), newSz, head.slice(cs, ce), dur, head.slice(ce), tail], { type: "video/webm" });
      } catch (eP) { return blob; }
    }, function () { return blob; });
  }

  /* ---- MP4 seekability ---------------------------------------------------
     Chrome's MediaRecorder MP4 is fragmented (moof/mdat pairs, mvhd duration
     0): many players show no timeline and upload sites reject it. Rebuild a
     regular fast-start MP4 from the fragments: ftyp + rewritten moov (real
     stts/stss/ctts/stsc/stsz/stco sample tables, patched durations, mvex
     dropped) + one mdat holding all samples. Failures fall back to patching
     the mvhd duration in place. */
  function mp4Boxes(u8, start, end, dv) {
    const out = [];
    let p = start;
    while (p + 8 <= end) {
      let size = dv.getUint32(p);
      const type = String.fromCharCode(u8[p + 4], u8[p + 5], u8[p + 6], u8[p + 7]);
      let hdr = 8;
      if (size === 1) { size = Number(dv.getBigUint64(p + 8)); hdr = 16; }
      else if (size === 0) size = end - p;
      if (size < hdr || p + size > end) break;
      out.push({ type: type, start: p, size: size, hdr: hdr, body: p + hdr, end: p + size });
      p += size;
    }
    return out;
  }
  function u32sbe(arr) {
    const b = new Uint8Array(arr.length * 4);
    const d = new DataView(b.buffer);
    for (let i = 0; i < arr.length; i++) d.setUint32(i * 4, arr[i] >>> 0);
    return b;
  }
  function makeBox(type, parts) {
    let len = 8;
    for (let i = 0; i < parts.length; i++) len += parts[i].length;
    const out = new Uint8Array(len);
    new DataView(out.buffer).setUint32(0, len);
    out.set([type.charCodeAt(0), type.charCodeAt(1), type.charCodeAt(2), type.charCodeAt(3)], 4);
    let o = 8;
    for (let i = 0; i < parts.length; i++) { out.set(parts[i], o); o += parts[i].length; }
    return out;
  }
  function mp4TrackInfo(u8, dv, moov) {
    const info = { movieTimescale: 1000, tracks: {} };
    const kids = mp4Boxes(u8, moov.body, moov.end, dv);
    const mvhd = kids.find(function (b) { return b.type === "mvhd"; });
    if (mvhd) info.movieTimescale = dv.getUint32(mvhd.body + (dv.getUint8(mvhd.body) === 1 ? 20 : 12)) || 1000;
    for (const trak of kids) {
      if (trak.type !== "trak") continue;
      const tk = mp4Boxes(u8, trak.body, trak.end, dv);
      const tkhd = tk.find(function (b) { return b.type === "tkhd"; });
      if (!tkhd) continue;
      const id = dv.getUint32(tkhd.body + (dv.getUint8(tkhd.body) === 1 ? 20 : 12));
      const mdia = tk.find(function (b) { return b.type === "mdia"; });
      let timescale = 0;
      if (mdia) {
        const mdhd = mp4Boxes(u8, mdia.body, mdia.end, dv).find(function (b) { return b.type === "mdhd"; });
        if (mdhd) timescale = dv.getUint32(mdhd.body + (dv.getUint8(mdhd.body) === 1 ? 20 : 12));
      }
      info.tracks[id] = { timescale: timescale || 1 };
    }
    return info;
  }
  function parseFragments(u8, dv, moov) {
    const trex = {};
    if (moov) {
      const mvex = mp4Boxes(u8, moov.body, moov.end, dv).find(function (b) { return b.type === "mvex"; });
      if (mvex) for (const tb of mp4Boxes(u8, mvex.body, mvex.end, dv)) {
        if (tb.type !== "trex") continue;
        trex[dv.getUint32(tb.body + 4)] = { desc: dv.getUint32(tb.body + 8), dur: dv.getUint32(tb.body + 12), size: dv.getUint32(tb.body + 16), flags: dv.getUint32(tb.body + 20) };
      }
    }
    const tracks = {};
    let fragmented = false;
    for (const top of mp4Boxes(u8, 0, u8.length, dv)) {
      if (top.type !== "moof") continue;
      fragmented = true;
      for (const traf of mp4Boxes(u8, top.body, top.end, dv)) {
        if (traf.type !== "traf") continue;
        let trackId = null, baseOff = null, defDesc = 0, defDur = 0, defSize = 0, defFlags = 0;
        const trafKids = mp4Boxes(u8, traf.body, traf.end, dv);
        for (const ch of trafKids) {
          if (ch.type !== "tfhd") continue;
          const fl = (dv.getUint8(ch.body + 1) << 16) | (dv.getUint8(ch.body + 2) << 8) | dv.getUint8(ch.body + 3);
          trackId = dv.getUint32(ch.body + 4);
          let p = ch.body + 8;
          if (fl & 0x1) { baseOff = Number(dv.getBigUint64(p)); p += 8; }
          if (fl & 0x2) { defDesc = dv.getUint32(p); p += 4; }
          if (fl & 0x8) { defDur = dv.getUint32(p); p += 4; }
          if (fl & 0x10) { defSize = dv.getUint32(p); p += 4; }
          if (fl & 0x20) { defFlags = dv.getUint32(p); p += 4; }
        }
        if (trackId === null) continue;
        const tx = trex[trackId] || {};
        if (!defDesc) defDesc = tx.desc || 1;
        if (!defDur) defDur = tx.dur || 0;
        if (!defSize) defSize = tx.size || 0;
        if (!defFlags) defFlags = tx.flags || 0;
        const T = tracks[trackId] || (tracks[trackId] = { samples: [], desc: defDesc, totalDur: 0, hasCto: false, negCto: false });
        const base = (baseOff !== null ? baseOff : top.start);
        let cursor = 0;
        for (const ch of trafKids) {
          if (ch.type !== "trun") continue;
          const ver = dv.getUint8(ch.body);
          const fl = (dv.getUint8(ch.body + 1) << 16) | (dv.getUint8(ch.body + 2) << 8) | dv.getUint8(ch.body + 3);
          let p = ch.body + 4;
          const count = dv.getUint32(p); p += 4;
          if (fl & 0x1) { cursor = base + dv.getInt32(p); p += 4; }
          let firstFlags = null;
          if (fl & 0x4) { firstFlags = dv.getUint32(p); p += 4; }
          for (let i = 0; i < count; i++) {
            let dur = defDur, size = defSize, flags = defFlags, cto = 0;
            if (fl & 0x100) { dur = dv.getUint32(p); p += 4; }
            if (fl & 0x200) { size = dv.getUint32(p); p += 4; }
            if (fl & 0x400) { flags = dv.getUint32(p); p += 4; }
            if (fl & 0x800) { cto = ver === 1 ? dv.getInt32(p) : dv.getUint32(p); p += 4; }
            if (i === 0 && firstFlags !== null) flags = firstFlags;
            if (!(size > 0) || cursor < 0 || cursor + size > u8.length) throw new Error("bad sample run");
            T.samples.push({ off: cursor, size: size, dur: dur, cto: cto, key: ((flags >>> 16) & 1) === 0 });
            cursor += size;
            T.totalDur += dur;
            if (cto !== 0) T.hasCto = true;
            if (cto < 0) T.negCto = true;
          }
        }
      }
    }
    return { tracks: tracks, fragmented: fragmented };
  }
  function runTable(type, samples, pick) {
    const flat = [];
    let cur = null, n = 0;
    for (const s of samples) {
      const v = pick(s);
      if (cur === null || v !== cur) { if (cur !== null) flat.push(n, cur); cur = v; n = 1; }
      else n++;
    }
    if (cur !== null) flat.push(n, cur);
    return makeBox(type, [u32sbe([0, flat.length / 2]), u32sbe(flat)]);
  }
  function remuxMp4(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const tops = mp4Boxes(u8, 0, u8.length, dv);
    const ftyp = tops.find(function (b) { return b.type === "ftyp"; });
    const moov = tops.find(function (b) { return b.type === "moov"; });
    if (!ftyp || !moov) throw new Error("no ftyp/moov");
    const frag = parseFragments(u8, dv, moov);
    if (!frag.fragmented) return null;
    const info = mp4TrackInfo(u8, dv, moov);
    const trackIds = Object.keys(info.tracks).map(Number).sort(function (a, b) { return a - b; });
    if (!trackIds.length) throw new Error("no tracks");
    let payload = 0;
    for (const id of trackIds) {
      const T = frag.tracks[id];
      if (!T || !T.samples.length) throw new Error("track without samples");
      if (T.negCto) throw new Error("negative cto");
      for (const s of T.samples) payload += s.size;
    }
    if (payload + 8 >= 0xFFFFFFFF) throw new Error("too large to remux");
    /* clone moov and patch durations in place */
    const clone = u8.slice(moov.start, moov.end);
    const dvC = new DataView(clone.buffer);
    const cloneMoov = { type: "moov", start: 0, body: 8, end: clone.length };
    const cKids = mp4Boxes(clone, cloneMoov.body, cloneMoov.end, dvC);
    let maxSec = 0;
    for (const id of trackIds) {
      const sec = frag.tracks[id].totalDur / (info.tracks[id].timescale || 1);
      if (sec > maxSec) maxSec = sec;
    }
    const setDur = function (b, val) {
      if (dvC.getUint8(b.body) === 1) dvC.setBigUint64(b.body + 24, BigInt(Math.round(val)));
      else dvC.setUint32(b.body + 16, Math.round(val));
    };
    const mvhd = cKids.find(function (b) { return b.type === "mvhd"; });
    if (mvhd) setDur(mvhd, maxSec * info.movieTimescale);
    for (const trak of cKids) {
      if (trak.type !== "trak") continue;
      const tk = mp4Boxes(clone, trak.body, trak.end, dvC);
      const tkhd = tk.find(function (b) { return b.type === "tkhd"; });
      const mdia = tk.find(function (b) { return b.type === "mdia"; });
      if (!tkhd || !mdia) continue;
      const id = dvC.getUint32(tkhd.body + (dvC.getUint8(tkhd.body) === 1 ? 20 : 12));
      const T = frag.tracks[id];
      if (!T) continue;
      const sec = T.totalDur / (info.tracks[id].timescale || 1);
      if (dvC.getUint8(tkhd.body) === 1) dvC.setBigUint64(tkhd.body + 28, BigInt(Math.round(sec * info.movieTimescale)));
      else dvC.setUint32(tkhd.body + 20, Math.round(sec * info.movieTimescale));
      const mdhd = mp4Boxes(clone, mdia.body, mdia.end, dvC).find(function (b) { return b.type === "mdhd"; });
      if (mdhd) setDur(mdhd, T.totalDur);
    }
    /* sample tables (stco regenerated once real offsets are known) */
    const buildTables = function (offsets) {
      const byTrack = {};
      for (const id of trackIds) {
        const T = frag.tracks[id];
        const name = { stts: 1, stss: 1, ctts: 1, stsc: 1, stsz: 1, stco: 1 };
        const stssIdx = [];
        T.samples.forEach(function (s, i) { if (s.key) stssIdx.push(i + 1); });
        byTrack[id] = {
          stts: runTable("stts", T.samples, function (s) { return s.dur; }),
          stss: (stssIdx.length && stssIdx.length < T.samples.length) ? makeBox("stss", [u32sbe([0, stssIdx.length]), u32sbe(stssIdx)]) : null,
          ctts: T.hasCto ? runTable("ctts", T.samples, function (s) { return s.cto; }) : null,
          stsc: makeBox("stsc", [u32sbe([0, 1, 1, T.samples.length, T.desc || 1])]),
          stsz: makeBox("stsz", [u32sbe([0, 0, T.samples.length]), u32sbe(T.samples.map(function (s) { return s.size; }))]),
          stco: makeBox("stco", [u32sbe([0, 1, offsets[id] || 0])])
        };
        void name;
      }
      return byTrack;
    };
    const TABLES = { stts: 1, stss: 1, ctts: 1, stsc: 1, stsz: 1, stco: 1, co64: 1 };
    const CONTAINERS = { moov: 1, trak: 1, mdia: 1, minf: 1, edts: 1, dinf: 1 };
    let tablesByTrack = buildTables({});
    const build = function (b, trackId) {
      if (b.type === "stbl") {
        const kids = mp4Boxes(clone, b.body, b.end, dvC);
        const parts = [];
        const stsd = kids.find(function (k) { return k.type === "stsd"; });
        if (stsd) parts.push(clone.slice(stsd.start, stsd.end));
        const T = tablesByTrack[trackId];
        if (T) {
          if (T.stts) parts.push(T.stts);
          if (T.stss) parts.push(T.stss);
          if (T.ctts) parts.push(T.ctts);
          if (T.stsc) parts.push(T.stsc);
          parts.push(T.stsz);
          parts.push(T.stco);
        }
        for (const k of kids) if (!TABLES[k.type] && k.type !== "stsd") parts.push(build(k, trackId));
        return makeBox("stbl", parts);
      }
      if (b.type === "moov") {
        const parts = [];
        for (const ch of mp4Boxes(clone, b.body, b.end, dvC)) {
          if (ch.type === "mvex") continue;   // fragment edit boxes: dropped in a regular file
          parts.push(build(ch, trackId));
        }
        return makeBox("moov", parts);
      }
      if (b.type === "trak") {
        const kids = mp4Boxes(clone, b.body, b.end, dvC);
        const tkhd = kids.find(function (k) { return k.type === "tkhd"; });
        const tid = tkhd ? dvC.getUint32(tkhd.body + (dvC.getUint8(tkhd.body) === 1 ? 20 : 12)) : trackId;
        return makeBox("trak", kids.map(function (k) { return build(k, tid); }));
      }
      if (CONTAINERS[b.type]) {
        return makeBox(b.type, mp4Boxes(clone, b.body, b.end, dvC).map(function (k) { return build(k, trackId); }));
      }
      return clone.slice(b.start, b.end);
    };
    const ftypBytes = u8.slice(ftyp.start, ftyp.end);
    let moovNew = build(cloneMoov, null);
    const offsets = {};
    let acc = ftypBytes.length + moovNew.length + 8;
    for (const id of trackIds) {
      offsets[id] = acc;
      for (const s of frag.tracks[id].samples) acc += s.size;
    }
    tablesByTrack = buildTables(offsets);
    moovNew = build(cloneMoov, null);
    if (ftypBytes.length + moovNew.length + 8 + payload !== offsets[trackIds[trackIds.length - 1]] + frag.tracks[trackIds[trackIds.length - 1]].samples.reduce(function (a, s) { return a + s.size; }, 0)) {
      throw new Error("remux size drift");
    }
    const hdr = new Uint8Array(8);
    const hd = new DataView(hdr.buffer);
    hd.setUint32(0, payload + 8);
    hdr.set([109, 100, 97, 116], 4);   // "mdat"
    const parts = [ftypBytes, moovNew, hdr];
    for (const id of trackIds) for (const s of frag.tracks[id].samples) parts.push(u8.subarray(s.off, s.off + s.size));
    return new Blob(parts, { type: "video/mp4" });
  }
  function patchMp4DurationInPlace(u8, ms) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const moov = mp4Boxes(u8, 0, u8.length, dv).find(function (b) { return b.type === "moov"; });
    if (!moov) return;
    const mvhd = mp4Boxes(u8, moov.body, moov.end, dv).find(function (b) { return b.type === "mvhd"; });
    if (!mvhd) return;
    const sec = ms / 1000;
    if (dv.getUint8(mvhd.body) === 1) {
      const ts = dv.getUint32(mvhd.body + 20) || 1000;
      dv.setBigUint64(mvhd.body + 24, BigInt(Math.round(sec * ts)));
    } else {
      const ts = dv.getUint32(mvhd.body + 12) || 1000;
      dv.setUint32(mvhd.body + 16, Math.round(sec * ts));
    }
  }
  function patchMp4Seekable(blob, ms) {
    if (!blob || !blob.arrayBuffer) return Promise.resolve(blob);
    return blob.arrayBuffer().then(function (ab) {
      const u8 = new Uint8Array(ab);
      try {
        const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
        const hasMoof = mp4Boxes(u8, 0, u8.length, dv).some(function (b) { return b.type === "moof"; });
        if (hasMoof) {
          const remuxed = remuxMp4(u8);
          if (remuxed) return remuxed;
        }
        patchMp4DurationInPlace(u8, ms);
        return new Blob([u8], { type: "video/mp4" });
      } catch (e) {
        try { patchMp4DurationInPlace(u8, ms); return new Blob([u8], { type: "video/mp4" }); }
        catch (e2) { return blob; }
      }
    }, function () { return blob; });
  }

  /* sinfinite streaming.js -> saveTake: whatever was captured downloads,
     including a partial take stopped early or killed by a recorder error. */
  function saveTake(wallSec) {
    const type = mime || (rec && rec.mimeType) || "";
    const isMp4 = /mp4/i.test(type);
    if (!chunks.length || frames < 1) {
      chunks = []; chunkBytes = 0;
      toast("Nothing was recorded — try recording again.", 2400);
      finishPending();
      return;
    }
    const raw = new Blob(chunks, { type: isMp4 ? "video/mp4" : "video/webm" });
    chunks = []; chunkBytes = 0;
    const fps = Math.round(frames / wallSec);
    const _cv4 = $id("scene");
    const resTag2 = _cv4 ? (_cv4.width + "x" + _cv4.height) : "1280x720";
    const orient = (_cv4 && _cv4.height > _cv4.width) ? "9x16" : "16x9";
    const name = "rooftop-cadence-" + orient + "-" + resTag2 + "-" + stamp() + extFor(type);
    const save = function (blob) {
      try {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) { } }, 60000);
      } catch (e) { }
      finishPending();
      toast("Clip saved · " + (blob.size / 1048576).toFixed(1) + " MB · " + fmtDur(wallSec) + " · " + resTag2 + " · " +
        (isMp4 ? "MP4" : "WebM") + (fps ? " · ~" + fps + " fps" : "") + (stoppedEarly ? " · stopped early" : ""), 4200);
    };
    if (!isMp4) {
      patchWebmDuration(raw, Math.round(wallSec * 1000)).then(save, function () { save(raw); });
    } else {
      /* defragment MP4 -> fast-start regular MP4 (scrubbable + uploadable) */
      patchMp4Seekable(raw, Math.round(wallSec * 1000)).then(save, function () { save(raw); });
    }
  }

  function onStopped() {
    const wasCreating = creating;
    creating = false;
    stopping = false;
    awaitSeek = false;
    clearTail();
    showBadge(false);
    const wallSec = takeStartMs ? Math.max(0.1, (Date.now() - takeStartMs) / 1000) : 0.1;
    /* the recorder object stays alive for the next take (sinfinite reuse) */
    if (wasCreating) saveTake(wallSec); else { chunks = []; chunkBytes = 0; }
    /* the tail is over: the playlist may advance to the next track now */
    Playlist.setHoldAdvance(false);
    if (pendingAdvance) {
      pendingAdvance = false;
      try { Playlist.releaseEndedAdvance(); } catch (e) { }
    }
  }

  /* ---------------------------------------------------------- UI + events */
  function hidePrompt() { const p = $id("audioPrompt"); if (p) p.classList.remove("visible"); }

  function toggle() {
    if (rec && rec.state === "recording") { manualStop(); return; }
    if (creating) { cancelStart(); return; }
    if (!Playlist.hasPlayable()) {
      const p = $id("audioPrompt");
      if (p) { p.classList.add("visible"); return; }
    }
    hidePrompt();
    start();
  }

  function init() {
    const recBtn = $id("btn-record");
    if (recBtn) recBtn.addEventListener("click", function (e) { e.stopPropagation(); toggle(); });
    const stopBtn = $id("recStopBtn");
    if (stopBtn) stopBtn.addEventListener("click", function (e) { e.stopPropagation(); toggle(); });
    const tune = $id("audioPromptTune");
    if (tune) tune.addEventListener("click", function (e) {
      e.stopPropagation();
      hidePrompt();
      /* load the first playable track and press play; the next Record tap
         then captures it from 0:00 (sinfinite prompt flow) */
      const cur = Playlist.state.current;
      if (!cur && Playlist.state.tracks.length) Playlist.loadAndPlay(0, true);
      else Playlist.playCurrent();
      toast("Music on — tap Record to capture from 0:00.", 3000);
    });
    const silent = $id("audioPromptSilent");
    if (silent) silent.addEventListener("click", function (e) { e.stopPropagation(); hidePrompt(); start(); });

    const resToggle = $id("rec-res-toggle");
    if (resToggle) resToggle.addEventListener("click", function () {
      if ((rec && rec.state === "recording") || creating) {
        toast("Stop recording before changing resolution.", 2600);
        return;
      }
      const next = curRes() === "1080p" ? "720p" : "1080p";
      if (typeof Runner !== "undefined") Runner.setExportRes(next);
      rec = null; stream = null; builtRes = "";
      const _cv5 = $id("scene");
      toast("Export resolution set to " + (_cv5 ? (_cv5.width + "×" + _cv5.height) : next), 2600);
    });

    const audioEl = el();
    audioEl.addEventListener("play", function () {
      if (awaitSeek) return;
      clearTail();
      if (creating && rec && rec.state === "inactive") startRecOnce();
    });
    audioEl.addEventListener("pause", function () {
      if (awaitSeek || stopping) return;
      if (rec && rec.state === "recording") stopTakeSoon();
    });
    audioEl.addEventListener("ended", function () {
      if (rec && rec.state === "recording") {
        pendingAdvance = true;
        stopTakeSoon();
      }
    });
  }

  return {
    init: init, toggle: toggle, start: start, stop: stop, stopForModeSwitch: stopForModeSwitch,
    frameRendered: frameRendered,
    isRecording: function () { return !!(rec && rec.state === "recording"); },
    isStarting: function () { return creating || recStarting; },
    /* test hooks: expose the transplanted patchers for verification */
    _test: {
      patchMp4Seekable: patchMp4Seekable,
      patchWebmDuration: patchWebmDuration,
      pickTakeMime: pickTakeMime,
      mimePrefs: [HIGH_MP4, "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"]
    },
    stats: function () {
      return {
        recording: !!(rec && rec.state === "recording"), recState: rec ? rec.state : "idle",
        arming: creating, frames: frames, mime: mime,
        chunks: chunks.length, chunkMb: +(chunkBytes / 1048576).toFixed(2),
        tail: !!tailIv, pendingAdvance: pendingAdvance, silentTake: silentTake,
        manualPump: manualPump, builtRes: builtRes, res: curRes()
      };
    }
  };
})();
