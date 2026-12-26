/* Ninja Santa dev bridge for the thin Perchance panel.
   Loads the hosted standalone game from GitHub Pages and mounts it in the
   Perchance panel. Relative src/assets paths are rebased onto the Pages host.
   Perchance kv / root.kv stay on the page, so the playlist kv-plugin hooks
   keep working. If https://youmake.ai/assets/js/perchance-boot.js mounts the
   YouMake Sites Bridge homepage mirror, those nodes and styles are removed
   so the game is what the panel shows. */
(function () {
  "use strict";
  if (window.__ninjaSantaDevBridge) return;
  window.__ninjaSantaDevBridge = true;

  var BASE = "https://youmakesi.github.io/ninja-santa/";
  var VERSION = "20261226a";
  var SITE_NODES = ".ym-bridge-banner, .ym-bridge-error, a.skip, header.site-header, main#main, #ym-checker-modal, footer.site-footer";

  function stripSitesBridge() {
    document.querySelectorAll(SITE_NODES).forEach(function (el) { el.remove(); });
    document.querySelectorAll('link[rel="stylesheet"]').forEach(function (link) {
      var href = link.getAttribute("href") || "";
      if (href.indexOf("https://youmake.ai/assets/css/") === 0) link.remove();
    });
    ["ym-bridge-boot-styles", "ymc-styles"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.remove();
    });
    document.querySelectorAll('script[src*="assets/js/link-checker.js"], script[src*="assets/js/dev-bridge.js"]').forEach(function (s) {
      if ((s.getAttribute("src") || "").indexOf("youmake.ai") !== -1) s.remove();
    });
  }

  function rebaseAttr(el, name) {
    if (!el.hasAttribute(name)) return;
    var v = (el.getAttribute(name) || "").trim();
    if (!v || /^(https?:|data:|blob:|mailto:|tel:|#)/i.test(v)) return;
    if (v.indexOf("src/") === 0) el.setAttribute(name, BASE + v);
  }

  function rebaseTree(node) {
    var all = [node].concat(Array.prototype.slice.call(node.querySelectorAll("*")));
    all.forEach(function (el) {
      if (el.nodeType !== 1) return;
      rebaseAttr(el, "src");
      rebaseAttr(el, "href");
      rebaseAttr(el, "poster");
    });
  }

  function rebaseScript(text) {
    return text.replace(/(["'])src\/assets\//g, "$1" + BASE + "src/assets/");
  }

  function runScripts(scripts) {
    scripts.forEach(function (code) {
      var s = document.createElement("script");
      s.textContent = rebaseScript(code);
      document.body.appendChild(s);
    });
  }

  function mount(html) {
    stripSitesBridge();
    var doc = new DOMParser().parseFromString(html, "text/html");
    var scripts = [];
    Array.prototype.slice.call(doc.body.querySelectorAll("script")).forEach(function (s) {
      scripts.push(s.textContent || "");
      s.remove();
    });
    var frag = document.createDocumentFragment();
    Array.prototype.slice.call(doc.body.childNodes).forEach(function (node) {
      var copy = document.importNode(node, true);
      if (copy.nodeType === 1) rebaseTree(copy);
      frag.appendChild(copy);
    });
    document.body.appendChild(frag);
    runScripts(scripts);
    stripSitesBridge();
  }

  function fail(msg) {
    stripSitesBridge();
    var d = document.createElement("p");
    d.textContent = "Ninja Santa could not load from GitHub Pages (" + msg + ").";
    document.body.appendChild(d);
    try { console.error("Ninja Santa bridge failed:", msg); } catch (e) {}
  }

  function boot() {
    stripSitesBridge();
    var obs = new MutationObserver(stripSitesBridge);
    obs.observe(document.documentElement, { childList: true, subtree: true });
    fetch(BASE + "index.html?v=" + VERSION, { cache: "no-store", credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .then(mount)
      .catch(function (e) { fail(e && e.message ? e.message : String(e)); });
  }

  if (document.body) boot();
  else document.addEventListener("DOMContentLoaded", boot);
})();
