# SPEC — Rooftop Cadence (Ninja Runner × Sinfinite Rig)

Living spec. Update it whenever the user adds or changes a requirement.

## 1. Origin

The user handed over a self-contained 16:9 **Christmas Rooftop Ninja Runner**
HTML file plus a Perchance handoff note, asking to **Frankenstein** it with
this generator's existing **Sinfinite rig** (the Lowrider Boulevard app's
graft of sinfinite's `streaming.js` + playlist loader): keep the widescreen
runner scene as the visual layer, swap in the proven playlist loader +
MediaRecorder pipeline instead of the runner file's simpler audio/export
code. This replaces the Lowrider Boulevard vertical app that previously
lived at this URL (its scene/drive/radio modules were retired; the Sinfinite
audio graph, playlist persistence pattern, and recorder patchers were
transplanted).

## 2. Requirements

R1. **16:9 stage**: responsive 16/9 box, native `1280×720` canvas, toggleable
    `1920×1080` export via `ctx.setTransform` scaling (logical world fixed).
R2. **60 FPS loop**: rAF with delta clamped to 36 ms; flat canvas ops,
    pre-rendered brick patterns, pooled particles — no blur filters.
R3. **Difficulties**: Casual (default — wide roofs 470–780, gaps 58–96,
    speed 220, sparse obstacles), Normal, Hardcore. Keys `1`/`2`/`3`.
R4. **Modes**: Auto-Run (default — AI brain jumps gaps/obstacles, records a
    clean lounge loop) and Play Mode (tap/click/`Space`/`W`/`↑` jump +
    double-jump, coyote time, jump buffer; falling/clipping ends the run
    with the game-over card + best distance in localStorage).
R5. **Visual anchors**: Ninja Santa (black/red shinobi hood, white pom-pom,
    trailing red scarf, royal-blue cloth toy sack with red/gold tie),
    bass-reactive moon halo, twinkling stars, far skyline, mid-ground water
    towers + glowing windows + pines, snowy brick foreground rooftops with
    draped twinkling lights, smoking chimneys, vents, antennas, two-layer
    drifting snow.
R6. **Audio bus (Sinfinite Sound graft)**: one `<audio crossOrigin=anonymous>`
    → lowpass → musicGain → master → `destination` AND analyser (silent leg)
    AND `MediaStreamAudioDestination`. Track changes swap only the element
    src, so recordings never lose the audio track. SFX synth routes through
    the master (heard + analysed + recorded).
R7. **Bass reactivity**: analyser bins covering **0–120 Hz** averaged once
    per frame into smoothed `bass` 0..1 (+ spectral-flux beat flag);
    pulses moon halo, bulbs, windows, pines, hero aura, scarf bounce.
    Toggleable via **Bass Glow**.
R8. **Playlist loader (Sinfinite graft)**: collapsible side panel; add files
    by picker or drag-and-drop onto the stage/panel; reorder ▲▼; remove;
    per-row duration; tap row to play, tap playing row to pause; relink
    missing files; transport Prev/Play/Next/Restart(track + run)/seek/
    volume; Shuffle + Loop-1 toggles; auto-advance on track end.
    Visitor blobs persist in IndexedDB via kv-plugin
    (`root.kv.rooftopTracks`); metadata in localStorage. Seeded tape (15):
    #1-3 the new spatial binaural masters (in `src/assets/audio/`), #4-15
    the twelve-track tape streamed from the artist's host. Seed order is
    canonical on reload; visitor tracks keep their saved order after the seeds.
R9. **Recording (Sinfinite recorder graft on the live canvas)**:
    `canvas.captureStream(0)` manual pump (fallback 60) + Sound streamDest
    audio; MIME in sinfinite order (`avc1,mp4a.40.2` → mp4 → vp9 webm →
    webm), 8 Mbps/128 kbps; MP4 defragmented to fast-start, WebM
    duration-patched; recorder built once and reused across takes (rebuilt
    only on resolution change / lost audio track). Start: pause → fresh run
    → awaited seek 0:00 → awaited `play()` (readyState hardening) → one
    real frame → `rec.start()`. End: track-end/pause → silence-polled tail
    (~1.2 s, auto-advance held, released after save); manual stop saves the
    partial take and pauses the song. 600 s hard cap. No-track prompt
    (Play a track / Record silent).
R10. **Clean frames**: Hide UI (`H`/`C`) and recording (`clean-rec`) hide
    all DOM chrome except the REC badge (elapsed, size, frames, MB) + Stop;
    exports are canvas-only regardless.
R11. **Packaging**: Perchance `src/` modules assembled by
    `src/tools/build.mjs` into the single `index.html` panel; brand-free,
    zero CDN/base64 assets; seeded audio ships as `src/` files. Listing
    meta: `$meta.icon` = the 1:1 Ninja Santa art, `$meta.image` = the 5:4
    rooftop art (hosted URLs in `main.pjs`; resized copies in
    `src/assets/meta/`).
R12. **Privacy**: visitor files stay on-device (IndexedDB); recordings
    download locally; nothing is uploaded. The playlist footer says so.
R13. **Dual mode / mode switch**: top-bar `Switch to Portrait` /
    `Switch to Widescreen` opens a confirmation modal ("keeps your music
    playing"); Runner `1280×720`/`1920×1080` ↔ Climber `720×1280`/
    `1080×1920` via the same HD tier. Confirming during an active take
    finishes + downloads it first (`Clip.stopForModeSwitch`: recorder stops
    without pausing the song; swap runs only after the patched blob's
    download click), then resizes. The one AudioContext/`<audio>`/playlist
    and bass are never recreated on a switch.
R14. **Portrait Wall Climber**: 4 snowy brick lanes scroll past Ninja Santa
    (royal-blue sack); tap L/R, swipe, arrows/`A`/`D`; Auto-Climb AI;
    shared Casual/Normal/Hardcore (climbSpeed/hazard/collect intervals).
    Pickups 100 Gold Gift, 75 Hot Cocoa, 50 Candy Cane, 25 Star Cookie,
    10 Mini Stocking (weighted, floating popups); hazards = falling
    ornaments, sliding icicles, opening shutters with amber telegraph.
    Play-Mode hit → game-over card + best score
    (`rooftop_cadence_climb_best_v1`); Auto-Climb dodges instead of dying.
R15. **Lives (Climber)**: start with 3 lives (heart HUD counter). Play-Mode
    hazard hits cost 1 life + 1.6 s invulnerability (blinking); zero lives →
    game over. Extra-life heart pickup spawns every 120–240 s of unpaused
    climb time on a random lane (one at a time), +1 life up to a cap of 5
    (overflow = +100 pts). Auto-Climb hits do not consume lives.

## 3. Non-goals / retired

- The Lowrider Boulevard driving app (SVG scene, steering wheel, tuner
  dial, lane game) that previously occupied this generator was replaced by
  this Frankenstein build; its Sinfinite-derived audio/playlist/recorder
  code lives on in `src/audio.js`, `src/playlist.js`, `src/clip.js`.
- No radio tuner/stations/static-hiss: the lounge has no dial, so a loaded
  track always plays at full quality.
- No AI text/image plugins; `main.pjs` imports only kv-plugin.
R16. **Warp doors + hit knockback (Climber, after Mayan Pop Mobile)**: open
    wall doors spawn one at a time on a random lane (first 7–12 s after reset,
    then every 18–30 s); entering one fast-climbs exactly **10 levels** in
    1.5 s (1 level = one 190 px window row), +200 pts, entities rush past and
    clear, spawns/collisions/AI freeze during the warp, then 1.6 s
    invulnerability. A Play-Mode hazard hit still costs 1 life and now also
    rewinds **5 levels** over 1.5 s (clamped at the ground); zero lives →
    game over. Auto-Climb dodges without life loss or knockback but uses doors.
R17. **Boss Mode (both modes)**: an unnamed skinny green holiday-monster
    (pure canvas-vector drawing, no assets/names) fights in Climber (perched
    top wall, lane-targeted thrown hazards) and Runner (hovering right,
    arcing hurled ornaments/icicles). Triggers every **100 levels** (door
    warps clamp cleanly at the threshold) / every **1,000 m**, via
    `Runner.spawnBoss()` or the top-bar Boss toggle. State machine:
    idle/shrug → 0.6 s telegraph (eye flash + claw wind-up) → attack →
    dizzy window (double damage, clean-dodge bonus +1). Unlabeled canvas HP
    bar with a tiny monster icon (records cleanly). Damage from auto-fired
    spinning stars (steady cadence, faster in dizzy) plus pickup-launched
    counter-projectiles/bursts (gold gift = 3-star burst, star cookie = 2).
    Defeat: confetti burst, +1000 pts & 20 s 2× score (Climber) / +50 m
    (Runner), wave speed-up. Auto modes dodge and still win; Play-Mode hit
    rules (life + rewind/invuln; Runner game-over) unchanged. During the
    fight, **all ambient obstacles/hazards are removed and stay removed**
    (Runner chimneys/vents cleared at spawn and suppressed on newly
    generated roofs; Climber ambient hazards cleared and their spawner
    paused) and **warp features toggle off** (frost chimneys render/trigger
    as plain chimneys, wall doors neither spawn nor warp) — the only
    incoming threat is the boss's own weaponry. Both resume when the
    fight ends.
R18. **Power-up modes (loot streaks)**: 5 Gold Gifts in a row → 30 s Shield
    (absorbs hits: no life loss, no rewind; cyan aura). 5 Candy Canes →
    30 s Shuriken Mode (auto-fires stars that destroy incoming hazards /
    obstacles / bolts on contact, +15 pts per Climber hazard). 5 Mini
    Stockings → 30 s Invisible (ghost alpha, passes through hazards). Every
    15 loot pickups spawns a Magnet pickup; grabbing it attracts nearby
    collectibles into the hero lane/position for 12 s. Compact HUD chip
    shows active icons + countdowns (turns red at ≤5 s); all counters and
    timers clear on reset/game-over retry. Falling hazards/bolts pulse red.
R19. **Chimney warp (Runner, after Mayan Pop Mobile pipes)**: select
    chimneys carry white blowing-snow/frost lines (vertical frost streaks,
    horizontal bands, bright snow cap, animated snow streamers — white,
    never green). Landing on or entering the mouth zone of a frost-lined
    chimney (jump arc over the mouth counts) triggers the Mayan warp:
    1.5 s fast-forward burst of 90 m, +25 m bonus at warp end, all
    obstacles/bolts ahead cleared, collisions/AI frozen, then 1.6 s
    invulnerability; travel **clamps cleanly at the 1,000 m boss
    threshold** (boss spawn gated until the warp ends). Each roof has at
    most one warp chimney, marked by a single `isWarpChimney: true` flag
    on the chimney created once at roof generation — never spawned per
    frame, never re-appended on warp, fully cleared on reset.
R20. **Wings, float & Hover Run (Runner)**: wing pickups spawn above
    rooftops; the stack caps at **25** (compact 🪽×N HUD chip in the
    brand pill, reset on game over/retry). A third jump press while
    airborne (triple-tap) consumes 1 wing for **3 s of Float** (gentle
    lift, reduced gravity). All upward flight (double-jump and Float
    alike) is ceiling-clamped: `hero.y` never goes above 96 px, so the
    hero stops at the very top of the screen instead of rising off it,
    then falls normally when the lift ends. At 25 wings: sparkle burst across the play
    area, all on-screen obstacles/bolts cleared, **10 s Hover Run**
    (sustained elevated glide across gaps), wing count resets to 0.
    Any chimney warp ending grants **3 s of no-fall protection**
    (reduced gravity + pit-save snap to the next roof) on top of the
    usual invulnerability.
R21. **Local high-score board**: persistent localStorage board
    (`rooftop_cadence_scores_v1`, zero external DB), separate top-5 per
    mode (Runner distance, Climber score; each entry: score, level where
    applicable, difficulty, date, optional 3-letter initials with a Skip
    button — the entry is saved immediately and initials backfill it).
    Game over shows a pulsing **NEW BEST!** banner when the run beats the
    previous best and highlights the fresh row. A 🏆 Scores toggle in the
    controls pill opens the board anytime (both modes listed); board UI
    hides automatically under clean-mode/clean-rec, so recording frames
    stay clean. Existing bests migrate intact: an empty board seeds #1
    from `rooftop_cadence_best_v3` / `rooftop_cadence_climb_best_v1`
    (the Climber best now actually loads at boot — its loader previously
    ran before the variable declaration and silently failed).
R22. **Snowflake coins, shop & 30 s perks (both modes)**: the spinning
    snowflake coin (static 256 px frame shipped as
    `src/assets/coin-frame.png`, spun procedurally in canvas via
    scaleX = cos(angle) so `captureStream` MP4 records the spin cleanly;
    procedural vector snowflake fallback if unloaded) is the coin
    collectible in Runner and Climber and backs the HUD coin badge
    (🪽-style chip) and shop balance. Wallet persists in localStorage
    (`rooftop_cadence_coins_v1`); coins come from coin pickups (+10),
    loot (+3 Climber / +5 boss pickups), distance (Runner +5/100 m,
    Climber +2/level), warps (+25) and boss defeats (+100). Shop perks
    (100/200/300 coins, never charged on insufficient balance, one active
    at a time) last 30 s each with full hazard protection and auto-clear
    on game over/retry: Runner Rocket Skates (auto-jump obstacles) /
    Snow Skis (surface-ramp glide over chimneys+gaps) / Snowmobile (plows
    through obstacles with spray); Climber Rocket Pack (1.6x thrust) /
    Grappling Hook (pulls up 5 levels clamped at the 100-level threshold,
    + protection) / Wing Suit (fast steering, hazards smashed through
    for +15). Active perk icon + countdown rides the power HUD chip
    (red under 5 s); all shop/coin UI hides in clean-rec. Opening
    the shop pauses the game (openShop/closeShop in runner.js);
    closing resumes only if the shop itself paused it, so a manually
    paused game stays paused. The same overlay-pause covers the
    playlist panel (pauseGameForOverlay/resumeGameFromOverlay with a
    MutationObserver on the panel's open class: opening pauses —
    including while changing tracks — closing/Esc resumes) and the
    Load-Your-Music picker (pauses on open, resumes on the file
    input's change/cancel when the visitor returns to the screen).
R23. **Spawn spacing, How-To pop-up & Home link**: natural Coin/Wing/
    loot spawns are spacing-gated — `runnerPickupClear` enforces a
    175 px horizontal gap in Runner (vs coins, wings, boss pickups,
    bolts and warp chimneys), `climberPickupClear` a 150 px same-lane
    vertical gap in Climber (vs collectibles, hazards, doors) — and a
    blocked spawn defers on a short retry timer instead of crowding,
    keeping pacing steady with no clusters or stacked overlaps (the
    `spawn*At`/test hooks force-place by design). The `? How-To`
    button opens a tabbed pop-up (16:9 Runner / 9:16 Climber:
    controls, warps & hazards, boss, power-ups, coins & scores),
    dismissible via Esc, ✕ or backdrop, with game input ignored while
    open, and auto-hidden in clean-rec like the shop modal. The
    🏠Home pill in the top bar links to https://youmake.si in a new
    tab (`noopener noreferrer`, music/recording unaffected) in both
    modes and hides with the HUD under Hide UI / clean-rec.
R24. **Stacked HUD bar**: the top HUD is a fixed 3-row stack
    (hud-row-status / hud-row-controls / hud-row-diff inside
    hud-top, column flex): Row 1 status pill (distance/score,
    roofs/level, lives, wings, coins, power chip) with the Home
    pill pinned top-right; Row 2 one controls pill (Auto/Play,
    Pause, Boss, Sound, Playlist, Shop, Trophy, How-To, Hide UI,
    Switch, Record) wrapping internally on narrow widths; Row 3
    the difficulty pill tucked underneath (left in Runner, centered
    in Portrait). The whole stack hides under Hide UI and clean-rec
    (only the REC badge + Stop stay visible while recording; the
    exit button is suppressed under clean-rec only).
R25. **Startup music pop-up**: on first load of a session (no
    sessionStorage flag rooftop_cadence_music_prompt_v1),
    maybeShowMusicModal shows a compact overlay with three buttons —
    Load Your Music (opens the on-device file picker via the shared
    audio-input), Select a Playlist (opens the 15-track panel), Skip.
    Any choice (or Esc/backdrop) marks the session flag so it never
    re-shows that session; game keys are ignored while open, the game
    keeps running behind it, and it hides under clean-rec/clean-mode
    like the other modals. Test hooks: showMusicPrompt /
    resetMusicPrompt, debug musicOpen/musicSeen.
