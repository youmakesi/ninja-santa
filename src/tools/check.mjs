// check.mjs — cheap sanity checks for the panel build.
//   node src/tools/check.mjs
import { panelNow, readSrc, ORDER } from "./build-node.mjs";

const problems = [];
const need = (name, text, where) => {
  if (text.indexOf(name) < 0) problems.push("missing marker in " + where + ": " + name);
};

const body = readSrc("body.html");

["stage", "scene", "stat-dist", "stat-roofs", "stat-a-lbl", "stat-b-lbl", "diff-pill", "btn-mode", "btn-pause", "btn-switch-view",
  "switch-modal", "switch-title", "switch-desc", "switch-rec-warn", "btn-switch-cancel", "btn-switch-confirm", "hint-controls", "go-primary-lbl", "go-best-lbl",
  "btn-sound", "btn-playlist", "btn-hide", "btn-record", "rec-label",
  "playlist-panel", "btn-bass", "btn-add-audio", "btn-close-pl", "audio-input",
  "pl-track-title", "pl-cur-time", "pl-dur-time", "pl-seek", "btn-prev",
  "btn-play-track", "btn-next", "btn-restart", "btn-shuffle", "btn-loop",
  "pl-volume", "pl-list", "pl-note", "pl-count", "rec-res-toggle",
  "hud-bottom", "hint-mode", "stat-power-wrap", "stat-wings-wrap", "stat-wings", "stat-coins-wrap", "coin-icon", "btn-shop", "shop-modal", "shop-body", "shop-balance", "btn-shop-close", "btn-trophy", "trophy-panel", "trophy-body", "btn-trophy-close", "go-newbest", "go-initials-wrap", "go-initials", "btn-initials-save", "btn-initials-skip", "toast", "gameover-overlay", "go-dist", "go-best",
  "gameover-reason", "btn-retry", "btn-switch-auto", "exitCleanBtn",
  "recBadge", "recBadgeTxt", "recStopBtn", "recProgressFill",
  "audioPrompt", "audioPromptTune", "audioPromptSilent", "btn-howto", "howto-modal", "btn-howto-close", "howto-tab-runner", "howto-tab-climber", "howto-runner", "howto-climber", "btn-home", "music-modal", "btn-music-load", "btn-music-playlist", "btn-music-skip"].forEach(id => {
    need('id="' + id + '"', body, "body.html");
  });
need('<canvas id="scene" width="1280" height="720">', body, "body.html");

// retired Lowrider scene must not ship as live markup
if (body.indexOf("stageWrap") >= 0) problems.push("body.html still references the retired stageWrap");

// real syntax check: compile each module + the assembled script
for (const m of ORDER) {
  const text = readSrc(m);
  if (!text.trim()) { problems.push("empty module: " + m); continue; }
  try { new Function(text); } catch (e) { problems.push("syntax error in " + m + ": " + e.message); }
}
const panel = panelNow();
const script = panel.slice(panel.indexOf("<script>") + 8, panel.lastIndexOf("</script>"));
try { new Function(script); } catch (e) { problems.push("syntax error in assembled script: " + e.message); }
if (panel.length > 400000) problems.push("panel unexpectedly large: " + panel.length);

// graft invariants: the Sinfinite hooks the runner depends on
["createMediaElementSource", "createMediaStreamDestination", "createAnalyser",
 "captureStream(0)", "requestFrame", "patchMp4Seekable", "patchWebmDuration",
  "stopTakeSoon", "seekToZeroAwaited", "stopForModeSwitch", "renderClimber",
  "COLLECTIBLE_TIERS", "autoClimbThink", "720x1280", "executeModeSwitch", "spawnDoor", "triggerDoorWarp", "LEVEL_PX", "spawnBoss", "drawBossMonster", "bossPos", "btn-boss", "registerLoot", "activatePower", "spawnLootAt", "bossFireT", "triggerRunnerWarp", "runnerWarpT", "spawnWarpChimney", "drawFallPulse", "isWarpChimney", "triggerHoverRun", "updateWingPickups", "drawWingPickups", "spawnWingPickup", "recordScore", "loadScores", "seedScores", "renderScoreBoard", "SCORE_KEY", "addCoins", "buyPerk", "renderShop", "perkActive", "drawCoinAt", "updateRunnerCoins", "coin-frame.png", "PERK_PRICES", "runnerPickupClear", "climberPickupClear", "PICKUP_GAP_X", "PICKUP_GAP_Y", "pickupGapRunner", "pickupGapClimber", "openHowto", "setHowtoTab", "howtoOpen", "youmake.si", "home-link", "hero.y < 96", "hud-row-status", "hud-row-controls", "hud-row-diff", "controls-main", "maybeShowMusicModal", "MUSIC_PROMPT_KEY", "musicOpen"].forEach(token => {
  need(token, panel, "assembled panel");
});

// perchance template characters must not leak into the HTML text outside <style>/<script>
const htmlOnly = panel.replace(/<style>[\s\S]*?<\/style>/, "").replace(/<script>[\s\S]*?<\/script>/, "");
const stray = htmlOnly.match(/(?<!\\)[\[\]{}]/g);
if (stray) problems.push("stray Perchance template characters in HTML: " + stray.length);

if (problems.length) {
  console.error("CHECK FAILED:\n - " + problems.join("\n - "));
  process.exitCode = 1;
} else {
  console.log("check ok — panel " + panel.length + " bytes, " + ORDER.length + " modules");
}
