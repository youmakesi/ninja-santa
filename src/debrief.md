# Debrief — Rooftop Cadence (Ninja Santa Music Video Runner)

## System Overview

Dual-mode canvas game on one page, built on the Sinfinite rig: one
`<audio>` element → lowpass → gains → speakers, with an analyser leg
(0–120 Hz bass via `Sound.read()`) and a `MediaStreamAudioDestination`
feeding the recorder. Source modules load in `src/tools/build-node.mjs`
ORDER (`util, audio, playlist, runner, clip, main`) and assemble into
identical `index.html`/`panel.html` (283,726 chars / 283,921 bytes).
`main.pjs` holds only
Perchance meta + the kv-plugin import; its `$meta.icon`/`$meta.image`
hosted URLs are user-owned.

- `src/audio.js` — `Sound`: the single-element graph, SFX synth routed
  through master, stall watchdog.
- `src/playlist.js` — `Playlist`/`LocalTracks`: 15 seeded tracks
  (#1–3 shipped masters in `src/assets/audio/`), visitor files in
  IndexedDB via `root.kv.rooftopTracks`, `seekToZeroAwaited()`.
- `src/clip.js` — `Clip`: Sinfinite recorder graft; `captureStream(0)`
  manual pump, MP4 fast-start (`patchMp4Seekable`) / WebM duration
  patch, seek-0 start, silence-tail stop, orientation filenames,
  `stopForModeSwitch(cb)` finishes+saves a take before any resize.
- `src/runner.js` — the game itself (~4,100-line IIFE): Runner physics
  (`autoRunThink`), Climber (`autoClimbThink`, continuous swipe),
  warps, boss, power-ups, wings, scores, coins/shop/perks, spawn
  spacing, How-To modal, test API + `debug()`.
- `src/body.html`/`src/style.css` — stage, HUD pills, playlist panel,
  switch/shop/How-To/game-over overlays, trophy panel, clean hiding.
- `src/main.js` — boot `Playlist.init() → Clip.init() → Runner.init()`,
  Esc handling, exposes `window.__rc = {Sound, Playlist, Clip, Runner}`.

Modes: 16:9 Runner (1280×720 logical, jump/double-jump/coyote+buffer,
Casual/Normal/Hardcore, 1,000 m boss thresholds) and 9:16 Climber
(720×1280, 4 lanes, 100-level boss thresholds, 3 lives + 1.6 s
invulnerability, ♥ every 120–240 s cap 5). Key systems in `runner.js`:
Mayan-style warps (`triggerDoorWarp` +10 levels/`triggerRunnerWarp`
+90 m, rewind −5 levels on Play hits); an unnamed canvas-vector boss
(`drawBossMonster`, auto-fired shuriken, HP bar, dizzy windows);
streak power-ups (`registerLoot`: 5 gifts=CC shield, 5 canes=shuriken,
5 stockings=invisible, every 15 loot=magnet); wings (stack 25,
triple-tap Float 3 s, Hover Run 10 s, ceiling clamp `hero.y < 96`);
local top-5 scores (`recordScore`/`seedScores`/`renderScoreBoard`,
key `rooftop_cadence_scores_v1`); snowflake coins + shop
(`addCoins`/`buyPerk`, wallet key `rooftop_cadence_coins_v1`, 30 s
perks at 100/200/300, static frame `src/assets/coin-frame.png` spun
procedurally by `drawCoinAt`); spawn spacing (`runnerPickupClear`
175 px X-gap, `climberPickupClear` 150 px same-lane Y-gap, defer-retry
timers); How-To pop-up (`openHowto`/`setHowtoTab`, `#howto-modal`);
🏠Home pill (`#btn-home` → https://youmake.si, new tab).

## Architectural Decisions

- One media element everywhere: music, analyser bass and the recorder
  all hang off the same element, so bass-reactive visuals and recorded
  audio can never drift, and mode switches never touch the audio graph.
- Mode switch = canvas resize only (`executeModeSwitch` +
  `applyCanvasResolution` in `runner.js`); an active recording is
  finished first via `Clip.stopForModeSwitch`, the song keeps playing.
- Warps are fixed-distance timelines (1.5 s, exact px/m travel),
  adapted from Mayan Pop Mobile's pipe warp but with spawns, AI and
  collisions frozen and travel clamped at the next boss threshold —
  no overshoot into the boss fight.
- Chimney warps are flag-only: `isWarpChimney` is rolled once in
  `createRooftop` (max one per roof) on the obstacle created there;
  nothing spawns chimney entities per frame/tick/render.
- Boss fights own the screen: `spawnBoss()` clears ambient obstacles/
  hazards and generation stays suppressed while `bossActive`
  (Runner roof rolls, Climber `spawnHazard` tick); frost chimneys and
  wall doors go inert. Only boss weaponry (`bossBolts`, thrown
  hazards via `spawnHazardAt`) remains.
- Power-up hit gates in one order at every hit site: perk/invisible/
  warp pass-through → shield absorb → damage. `resetPowerups()` is
  wired into both `resetWorld()` and `resetClimber()` so no timer
  leaks across retries or mode switches.
- Scores are localStorage-only: `recordScore()` saves immediately,
  initials backfill by entry id (`commitInitials`); `seedScores`
  migrates the legacy per-mode bests; `renderScoreBoard` re-sorts and
  caps defensively on every read.
- Coin art ships as one static 256 px frame, spun with `scaleX =
  cos(angle)` in `drawCoinAt` — clean inside `captureStream`, unlike
  the source APNG/GIF which were far heavier and unreliable to record.
- Spawn spacing is a predicate + defer pattern: natural spawns call
  `runnerPickupClear`/`climberPickupClear` and, when blocked, retry in
  0.25–0.6 s instead of forcing placement. Test hooks
  (`spawnCoin`, `spawnWingPickup`, `spawnDoorAt`, `spawnHazardAt`,
  `spawnLootAt`) deliberately bypass spacing (force placement).
- The How-To is static markup in `body.html` with tab state in
  `runner.js` (`setHowtoTab`); Esc closes it in `src/main.js`, the
  Runner keydown handler ignores game keys while it is open, and
  clean-rec hiding reuses the shop modal's CSS rule. The game is not
  paused behind it (lounge/record-safe).
- The Home pill is a plain `<a target="_blank">` inside `.hud-top`:
  Hide-UI/clean-rec hiding inherits from `.hud-top`, the
  `.controls-pill` class gives it the stage-tap exclusion, and a new
  tab means music/recording are never interrupted.
- Top HUD is a fixed 3-row stack (hud-row-status/-controls/-diff
  inside hud-top): status + pinned Home pill, one wrapping controls
  pill, difficulty tucked under; clean-rec hides the whole stack via
  hud-top and specifically suppresses the exit-clean button, leaving
  only the REC badge + Stop visible mid-recording.
- Every jump/float ascent is ceiling-clamped in the Runner tick
  (`hero.y < 96` → pin + zero upward velocity), applied after all
  airborne branches so double-jump, Float and Hover share it.
- New JS ships with zero explanatory comments (house rule); spec
  intent lives in `src/SPEC.md` (R1–R23), behaviour in this file.

## Rejected Alternatives

- Shipping the attached APNG (11.4 MB) or GIF (4.4 MB) coin animation:
  quota-heavy and spin capture inside recordings was unreliable —
  replaced by one 89 KB static frame + procedural spin.
- A speed-multiplier warp copied literally from Mayan Pop Mobile
  (`gameSpeed = 16`): travel distance varies with frame pacing and
  overshoots boss thresholds — replaced by exact px/m timelines.
- Spawning warp-chimney entities per frame (an early test hook did
  this and stacked duplicates): replaced by the flag-only model.
- Server-side/DB high scores and coin wallet: rejected for scope and
  privacy — everything personal stays in localStorage/IndexedDB.
- Naming the boss after its obvious source character: kept unnamed
  (pure vector `drawBossMonster`) in all UI, code and docs.
- Pausing the game behind the How-To pop-up: rejected — overlays are
  non-pausing (like the shop), so recordings and Auto modes roll on;
  clean-rec hides the modal instead.
- A separate `<audio>` element for recording: rejected — one element
  plus `MediaStreamAudioDestination` keeps music, bass and capture
  in lockstep through mode switches.

## Fragile Areas

- Build: there is no Node shell in the agent environment; replicate
  `src/tools/build.mjs` in the worker (escape Perchance chars in body
  only, trim trailing whitespace, module ORDER above) and
  `new Function`-check every module plus the assembled script before
  writing `index.html`/`panel.html`. The patch tool has historically
  misplaced hunks after the IIFE's closing `})();` at EOF — prefer
  count-checked exact-string replacements and re-check syntax.
- Packaging: Perchance's generator zip ships only `main.pjs`,
  `index.html` and `src/` — `panel.html` (the byte-identical build
  duplicate) is workspace-only and absent from platform zips; the
  platform's save/export may also append trailing newlines to
  `index.html` at EOF (zero code difference; workspace builds end
  with exactly one newline after `</script>`). Verified clean by an
  external zip pass: syntax, template, Startup Music Pop-Up and
  full regression checks all green, zero dropped features.
- Live preview: file edits need `page_refresh` before `page_eval`
  reflects them; background rAF is throttled, so poll in tight
  100–120 ms segments ≤ ~15 s. Direct canvas `toDataURL` captures and
  element captures are reliable; full-page snapshots can blank while
  the preview document is hidden.
- `debug()` on `window.__rc.Runner` is the verification surface
  (`pickupGapRunner`, `pickupGapClimber`, `howtoOpen`, `chimneyDups`,
  `coins`, `wings`, `floatT`...). Magnet attraction legitimately
  moves pickups after spawn, so spacing minima are only asserted
  while `magnet <= 0`.
- Timer-reset contract: every natural spawn function now returns a
  bool and its tick site must map `false` to a short retry
  (`collectTimer`, `hazardTimer`, `doorTimer`, `extraLifeTimer`,
  `wingTimer`, `coinTimer`, `bossPickupTimer`) or pacing silently
  breaks. `spawnHazardAt` (boss throws) must stay ungated.
- `src/runner.js` is a monolith: line numbers shift constantly —
  anchor edits by code text (`grep`), and remember `updateStatsUI`
  has separate Runner/Climber branches (HUD additions needed in both).
- localStorage keys are load-bearing (`rooftop_cadence_scores_v1`,
  `rooftop_cadence_coins_v1`, legacy bests, playlist metadata): the
  Climber legacy-best loader once sat before its `let` declaration
  and failed silently (TDZ swallowed by try/catch) — keep loaders
  immediately after their declarations.
- `hero.y` is the feet position; sprite top is ~76 px above it (~91 px
  at jump-stretch) — the basis of the 96 px ceiling clamp. Runner
  popups are screen-space (subtract `worldScroll`).
- `main.pjs` `$meta.icon`/`$meta.image` are user-updated hosted URLs;
  never overwrite them when rebuilding the panel.
