# Rooftop Cadence — Ninja Santa Runner × Sinfinite Rig

A single-page Perchance generator: a **dual-mode Ninja Santa music-video
machine** — 16:9 widescreen rooftop runner **and** a 9:16 Portrait Wall
Climber (snowy brick wall, moon, drifting snow, twinkling holiday lights)
that **Frankensteins** both scenes onto this
generator's proven **Sinfinite rig** — the single-element WebAudio graph,
the persistent playlist loader, and the one-take MediaRecorder pipeline
(recorder reuse, awaited seek-0 start, silence-polled tail stop, MP4
defrag-to-fast-start + WebM duration patch).

## The scene (visual layer)

- Native `1280×720` canvas (toggle `1920×1080` export), delta-clamped 60 FPS
  loop, flat 2D ops only (pre-rendered brick patterns, pooled particles).
- **Ninja Santa**: black/red shinobi hood with white pom-pom, trailing red
  scarf (springy node trail), royal-blue cloth toy sack slung over his
  shoulder with red/gold tie cord.
- **Difficulties** (keys `1`/`2`/`3`, default Casual): Casual (wide roofs,
  chill pace), Normal, Hardcore — gap/width/speed/obstacle profiles in
  `DIFFICULTIES` in `src/runner.js`.
- **Auto-Run** (default, hands-free lounge/recording mode) or **Play Mode**:
  tap/click or `Space`/`W`/`↑` to jump and double-jump (coyote time + jump
  buffer). Missing a gap in Play Mode ends the run (`Snowbank Landing!`);
  Auto-Run just resets the world and keeps cruising.
- Obstacles (chimneys with smoke, vents) scale with difficulty; Auto-Run's
  brain jumps gaps and obstacles and double-jumps to the next roof.
- **Frost chimneys warp you**: some chimneys are lined with crisp white
  blowing-snow/frost lines. Landing on or jumping into one's mouth fires a
  1.5 s fast-forward burst (+90 m, +25 m bonus, obstacles cleared, brief
  invulnerability, 3 s no-fall protection) — Mayan Pop Mobile's pipe warp,
  clamped at the 1,000 m boss threshold.
- **Wings**: grab wing pickups (stacks to 25, HUD counter). Triple-tap in
  mid-air spends a wing to float for 3 s; at 25 wings you get a sparkle
  burst + 10 s of Hover Run gliding over everything.
- **Snowflake coins & Shop**: spinning snowflake coins drop in both
  modes (+10) alongside distance/level, warp (+25) and boss-defeat
  (+100) earnings. Spend them in the 🛒 Shop on 30 s perks (with hazard
  protection): Rocket Skates/Pack, Snow Skis/Grappling Hook, Snowmobile/
  Wing Suit — Runner or Climber flavours of each tier.

## Portrait Wall Climber (9:16)

- **Switch to Portrait** (top bar) opens a confirmation modal
  ("keeps your music playing"); confirming swaps Runner ↔ Climber. If a
  recording is active it is finished and downloaded **before** the canvas
  resizes; the single `AudioContext`, playlist track/position and bass keep
  running uninterrupted (`Clip.stopForModeSwitch` stops the recorder
  without pausing the song and only then swaps sizes).
- Canvas `720×1280` (or `1080×1920` HD toggle), four snowy brick lanes scroll
  downward past Ninja Santa (royal-blue cloth toy sack on his back).
  Tap left/right half, swipe, or `←`/`→` / `A`/`D` to sidestep;
  **Auto-Climb** dodges/chases gifts on its own. Same Casual/Normal/Hardcore.
- Pickups (floating score popups): **Gold Gift 100 · Hot Cocoa 75 ·
  Candy Cane 50 · Star Cookie 25 · Mini Stocking 10**.
- Hazards: falling glass ornaments, sliding icicles, and opening window
  shutters (amber telegraph frame before it swings open).
- **Open warp doors** (arched, glowing, marked ↑10) appear on a lane every
  ~18–30 s. Entering one fast-climbs you **10 levels** in 1.5 s (+200 pts)
  — Mayan Pop Mobile's pipe warp — then brief invulnerability.
- **Lives**: the climb starts with **3 lives** (heart counter in the top bar).
  A hazard hit in Play Mode costs one life, **knocks you back 5 levels**
  over 1.5 s (Mayan-style rewind), and grants 1.6 s of blinking
  invulnerability; at zero lives the climb ends (`Slipped Off the Brick!`,
  best score saved). An **extra-life heart**
  pickup spawns on a random lane every **2–4 minutes** of climb time
  (max 5 lives; overflow converts to +100 pts). Auto-Climb still dodges
  hazards without losing lives.
- **Boss fight**: every **100 levels** (door warps stop cleanly at the
  threshold) or **1,000 m** on rooftops — or hit the top-bar **Boss**
  toggle / `Runner.spawnBoss()`. A lanky green holiday-monster perches
  above the wall (or looms ahead in the Runner) with an unlabeled HP bar:
  dodge its 0.6 s telegraphs, then punish the dizzy window. Ninja Santa
  auto-fires spinning stars at it; gold gifts/star pickups launch bonus
  bursts. Winning pays +1000 pts and 20 s of 2× score, then the next wave
  climbs/runs slightly faster.
- **Power-up streaks**: 5 Gold Gifts in a row → **Shield** (30 s, absorbs
  hits); 5 Candy Canes → **Shuriken Mode** (30 s, stars destroy incoming
  hazards); 5 Mini Stockings → **Invisible** (30 s ghost, pass through
  hazards). Every 15 loot spawns a **Magnet** that pulls nearby loot to
  Santa for 12 s. Active timers show in the top bar (they tick red under
  5 s). Falling hazards pulse red so they are easy to spot.

## The Sinfinite graft (audio / playlist / recorder)

```
src/audio.js     Sound: one <audio> (crossOrigin=anonymous)
                   → lowpass → musicGain → master
                   → speakers + analyser (silent leg) + MediaStreamDestination
                 read(): low-band (0–120 Hz) bass 0..1 + spectral-flux beat,
                 once per frame. SFX blips route through the same master,
                 so they are heard, analysed, and recorded.
src/playlist.js  Playlist + LocalTracks: picker + drag-and-drop adding,
                 ▲▼ reorder, remove, durations, tap-to-play, relink missing
                 files, Prev/Play/Next/↺, seek, volume, Shuffle, Loop 1.
                 Visitor files persist on-device in IndexedDB via
                 kv-plugin (root.kv.rooftopTracks); metadata in
                 localStorage (rooftop_cadence_playlist_v1). The seeded tape
                 is 15 tracks: three new spatial binaural masters at #1-3
                 (src/assets/audio/) + the twelve-track tape at #4-15
                 streamed from the artist's host (youmakesi.github.io/sinfinite).
                 host (youmakesi.github.io/sinfinite).
src/clip.js      Clip: the Sinfinite one-take recorder on the live canvas —
                 captureStream(0) manual pump (fallback 60), MP4 first
                 (sinfinite mime order, 8 Mbps/128 kbps) defragmented to
                 fast-start, WebM duration-patched; start = pause → fresh
                 run → awaited seek 0:00 → awaited play() → one real frame
                 → recorder.start(); end = silence-polled tail (~1.2 s)
                 with playlist auto-advance held, then released.
src/runner.js    The scene/game (attached Rooftop Cadence script with its
                 own simple audio/playlist/recorder excised and bridged to
                 Sound/Playlist/Clip). Exposes Runner.init/resetWorld/
                 renderFrameOnce/setExportRes/debug for Clip + tests.
src/util.js      $ / clamp / fmtDur / pad2 / toast helpers.
src/main.js      Boot: Playlist.init → Clip.init → Runner.init, Hide-UI /
                 clean-mode wiring, button-blur so Space never re-triggers.
src/tools/       build.mjs + build-node.mjs assemble index.html/panel.html
                 from src/; check.mjs sanity-checks markers + syntax.
```

## Bass reactivity

`Sound.read()` averages the FFT bins covering **0–120 Hz** into one smoothed
`bass` value (plus a flux beat flag). The runner pulses the moon halo,
holiday bulb glow, window bloom, pine lights and the hero's moonlight aura
with it, bounces the scarf trail on bass+beat, and the **Bass Glow** toggle
(in the playlist header) turns it off. No music playing → bass decays to 0.

## Controls

| Input | Action |
| --- | --- |
| Tap / click / `Space` / `W` / `↑` | Jump, double-jump (Play Mode; also hops in Auto-Run) |
| Tap L/R, swipe, `←`/`→`, `A`/`D` | Climber: sidestep between the 4 lanes |
| `1` / `2` / `3` | Casual / Normal / Hardcore |
| `P` | Pause / resume |
| `R` | Record toggle (starts from track 0:00) |
| `H` / `C` or **Hide UI** | Clean mode — DOM chrome hides; ✕ brings it back |
| `Esc` | Close playlist / prompt / switch modal |

During recording the HUD auto-hides (`clean-rec`) so the live view is the
clean 16:9/9:16 frame; the REC badge (elapsed · size · frames · MB) + **Stop**
remain on screen. The exported video is the canvas alone either way.

## Recording

Tap **Record 16:9** (Runner) or **Record 9:16** (Climber): the song pauses, the run resets, the track seeks to
0:00 (awaited), plays, one real frame lands on the canvas, then the reused
MediaRecorder starts. The take runs to the track's end — the recorder keeps
rolling ~1.2 s into analyser silence so the encoder tail survives, and the
next track never bleeds in — or tap Record/Stop to save the partial take.
Hard cap 600 s. MP4 (fast-start, seekable) where the browser can mux it,
else WebM (duration-patched). No track loaded → a prompt offers to play a
track or **Record silent**. Switch `Export: 1280×720 ↔ 1920×1080` in the
playlist footer (while idle) — in Climber it reads `720×1280 ↔ 1080×1920`.
Filenames carry orientation + size, e.g.
`rooftop-cadence-9x16-720x1280-….mp4`.

## Privacy

Nothing the visitor adds or types leaves the device: your audio files are
stored in this browser's IndexedDB, recordings download to your device, and
the three new masters ship inside the generator (`src/assets/audio/`); the
#4-15 tape tracks stream from the artist's host (connection needed), as the
playlist footer says.
Note for the upgraded start flow: recording pauses and **restarts the
current track from 0:00** (Sinfinite behaviour).

## Storage keys (this device only)

- `rooftop_cadence_playlist_v1` — track metadata (names, durations, kv keys), order, shuffle/loop
- `rooftop_cadence_best_v3` — best Play-Mode distance (m)
- `rooftop_cadence_climb_best_v1` — best Climber score (pts)
- `rooftop_cadence_scores_v1` — local top-5 high-score board per mode (score, level, difficulty, date, initials); seeds #1 from the bests above
- `rooftop_cadence_coins_v1` — snowflake-coin wallet for the Coin Shop (100/200/300-coin 30s perks)
- IndexedDB via kv-plugin (`root.kv.rooftopTracks`) — visitor audio blobs

Seeded tracks always return on reload (removing one lasts the session);
visitor tracks persist until removed.
