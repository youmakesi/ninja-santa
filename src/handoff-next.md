# Handoff — Rooftop Cadence (next session)

Status: final verified-clean state — spawn spacing, How-To pop-up,
🏠Home link, Startup Music Pop-Up, clean stacked HUD bar, shop/
playlist/picker overlay-pause, dead-CSS cleanup, on top of
coins/shop/perks, local top-5 scores, wings/float ceiling, boss
cleanup, warps and power-ups. Panel `index.html`/`panel.html`
byte-identical (283,726 chars / 283,921 bytes, single trailing
newline). An external zip pass verified syntax, Perchance-template,
Startup Music Pop-Up and full regression checks with zero dropped
features; wrap-up packaging notes are in `src/debrief.md` (Fragile
Areas). Read `src/debrief.md` (4-section system debrief) and
`src/SPEC.md` R1–R25 for the living spec. `src/README.md` is the
user-facing summary.

## Shipped this session (exact files)

- `src/runner.js` — `runnerPickupClear`/`climberPickupClear` +
  `PICKUP_GAP_X`/`PICKUP_GAP_Y`, defer-retry wiring at all natural
  spawns (wings, coins, boss pickups/magnet, Climber loot/heart/
  magnet/door/hazard); How-To wiring (`openHowto`, `setHowtoTab`,
  `closeHowto`, keydown guard, API `openHowTo`/`closeHowTo`);
  `debug()` gains `pickupGapRunner`, `pickupGapClimber`, `howtoOpen`.
- `src/body.html` — `? How-To` button (`#btn-howto`), `#howto-modal`
  (tabs `#howto-tab-runner`/`#howto-tab-climber`, bodies
  `#howto-runner`/`#howto-climber`), 🏠Home pill (`#btn-home` →
  https://youmake.si, `_blank` + `noopener noreferrer`).
- `src/style.css` — `.howto-*` card/tab/body styles, clean-rec hiding
  for `#howto-modal`, `.home-pill`/`.home-link`.
- `src/main.js` — Esc also closes `#howto-modal`.
- `src/SPEC.md` — R23 (spacing + How-To + Home). `src/debrief.md`,
  `src/handoff-next.md`, `src/status.md` — Phase 2 doc offload.
  `src/tools/check.mjs` — new ID/token markers.
- `index.html`/`panel.html` — rebuilt, byte-identical.

## Verified live (recipes in `src/debrief.md` § Fragile Areas)

- Runner spacing: natural Auto-Run sampling, min `pickupGapRunner`
  681 px (floor 175), coins/wings flowing. Climber: min same-lane
  `pickupGapClimber` 180 px (floor 150), natural door seen on screen
  + warp fired. Assert minima only while `magnet <= 0`.
- How-To: open via `#btn-howto`, tab switch, Esc close, ✕ close;
  screenshots `scratch/shots/howto-desktop.png`,
  `scratch/shots/howto-phone.png`; clean-rec computed style
  hidden/0/none. Home: attrs on `#btn-home`, rects inside stage at
  1280×800, no overlaps (phone 390×844 portrait), `.hud-top` hidden
  under clean-rec; shots `scratch/shots/home-desktop.png`,
  `scratch/shots/home-phone.png`.

## Test hooks (`window.__rc.Runner`, details in debrief)

`jump`, `setMode`, `switchMode`, `spawnCoin`, `spawnWingPickup`,
`spawnDoorAt`, `spawnHazardAt`, `spawnLootAt`, `spawnExtraLife`
(forced), `spawnWarpChimney`, `spawnBoss`, `setCoins`,
`setExtraLifeTimer`, `openHowTo`/`closeHowTo`, `debug()`.
Force hooks bypass spawn spacing by design — use natural spawns when
asserting gaps.

## Open / optional next items

- Tuning only: boss HP/cadence pacing, wing/coin spawn cadence,
  hazard density per difficulty. No known defects.
- If adding HUD elements: check both `updateStatsUI` branches and
  phone-width wrap (see `home-phone.png` — the controls pill itself
  already overflows at 390 px; new pills should wrap, not widen).
- After any edit: rebuild via the replicated build (debrief §
  Fragile Areas) or `node src/tools/build-node.mjs`, then
  `node src/tools/check.mjs`, `page_refresh`, verify in preview.
- `main.pjs` in the workspace has user-owned hosted
  `$meta.icon`/`$meta.image` URLs — never overwrite.
## Later hotfixes (same session, all verified)

- Stacked HUD bar: 3 hud-row rows + wrapping controls pill + clean-rec exit suppression (`src/body.html`, `src/style.css`).
- Startup Music Pop-Up: `#music-modal`, session-once via sessionStorage, Esc/backdrop, clean hiding (`src/body.html`, `src/style.css`, `src/runner.js`, `src/main.js`).
- Overlay-pause: shop/playlist/picker pause + resume (`pauseGameForOverlay`/`resumeGameFromOverlay`, panel MutationObserver) in `src/runner.js`; Esc shop close in `src/main.js`.
- Dead CSS rule removed (`src/style.css` exit-clean-btn selectors); panel rebuilt byte-identical (283,726 chars, single trailing newline).
- External zip verification: PASS (syntax, Perchance templates, Startup Music Pop-Up checks, full regressions, zero dropped features). Packaging notes in `src/debrief.md` Fragile Areas.
