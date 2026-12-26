/* main.js — boot: wire the playlist + recorder, start the runner loop. */
(function () {
  Playlist.init();
  Clip.init();
  Runner.init();

  const stage = document.getElementById("stage");
  const hideBtn = document.getElementById("btn-hide");
  function setClean(on) {
    if (stage) stage.classList.toggle("clean-mode", !!on);
    if (hideBtn) {
      hideBtn.textContent = on ? "Show UI" : "Hide UI";
      hideBtn.classList.toggle("active", !!on);
    }
  }
  if (hideBtn) hideBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    setClean(!(stage && stage.classList.contains("clean-mode")));
  });
  const exitBtn = document.getElementById("exitCleanBtn");
  if (exitBtn) exitBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    setClean(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.code === "KeyH" || e.code === "KeyC") {
      /* the runner's own keydown also toggles .clean-mode for H/C; keep this
         handler for the button label sync */
      setTimeout(function () {
        const on = stage && stage.classList.contains("clean-mode");
        if (hideBtn) {
          hideBtn.textContent = on ? "Show UI" : "Hide UI";
          hideBtn.classList.toggle("active", !!on);
        }
      }, 0);
    }
    if (e.code === "Escape") {
      const p = document.getElementById("playlist-panel");
      const b = document.getElementById("btn-playlist");
      if (p) p.classList.remove("open");
      if (b) b.classList.remove("active");
      const sm = document.getElementById("switch-modal");
      if (sm) sm.classList.remove("visible");
      const ap = document.getElementById("audioPrompt");
      if (ap) ap.classList.remove("visible");
      const hm = document.getElementById("howto-modal");
      if (hm) hm.classList.remove("visible");
      const mm = document.getElementById("music-modal");
      if (mm && mm.classList.contains("visible")) { mm.classList.remove("visible"); try { sessionStorage.setItem("rooftop_cadence_music_prompt_v1", "1"); } catch (e) {} }
      const shm = document.getElementById("shop-modal");
      if (shm && shm.classList.contains("visible") && typeof Runner !== "undefined" && Runner.closeShop) Runner.closeShop();
    }
  });

  /* Blur buttons after a click so Space (jump / play-pause) can never
     re-trigger a focused button mid-run. */
  document.addEventListener("click", function (e) {
    const b = e.target && e.target.closest ? e.target.closest("button") : null;
    if (b) b.blur();
  });

  /* validation / debug surface for the live preview */
  window.__rc = { Sound: Sound, Playlist: Playlist, Clip: Clip, Runner: Runner };
})();
