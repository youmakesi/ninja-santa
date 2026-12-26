(function () {
  "use strict";
  if (window.__ninjaSantaDevBridge) return;
  window.__ninjaSantaDevBridge = true;

  var BASE = "https://youmakesi.github.io/ninja-santa/";
  var VERSION = "20261226c";
  var PAGES_HOST = "youmakesi.github.io";
  var PAGES_PREFIX = "/ninja-santa/";
  var SLUG = "ninja-santa";
  var PERCHANCE_HOST = /^([a-z0-9-]+\.)?perchance\.org$/;
  var SITE_NODES = ".ym-bridge-banner, .ym-bridge-error, a.skip, header.site-header, main#main, #ym-checker-modal, footer.site-footer";

  function slugFromPath(pathname) {
    return String(pathname || "").replace(/^\/+/, "").split("/")[0];
  }

  function checkHost() {
    var h = location.hostname, p = location.pathname;
    var ok = false, where = "";
    if (h === PAGES_HOST) {
      ok = (p === PAGES_PREFIX.slice(0, -1) || p.indexOf(PAGES_PREFIX) === 0);
      where = "pages";
    } else if (h === "localhost" || h === "127.0.0.1") {
      ok = true;
      where = "pages";
    } else if (PERCHANCE_HOST.test(h)) {
      var slug = slugFromPath(p);
      if (!slug || slug === "output") {
        try {
          if (document.referrer) slug = slugFromPath(new URL(document.referrer).pathname);
        } catch (e) {}
      }
      ok = (slug === SLUG);
      where = "perchance";
    }
    return { ok: ok, where: where };
  }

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

  function watchSitesBridge() {
    stripSitesBridge();
    var obs = new MutationObserver(stripSitesBridge);
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  function rebaseAttr(el, name) {
    if (!el.hasAttribute(name)) return;
    var v = (el.getAttribute(name) || "").trim();
    if (!v || /^(https?:|data:|blob:|mailto:|tel:|#)/i.test(v)) return;
    if (v.indexOf("src/") === 0) {
      el.setAttribute(name, BASE + v);
      if (name === "src" && (el.tagName === "IMG" || el.tagName === "AUDIO")) el.setAttribute("crossorigin", "anonymous");
    }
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

  function block() {
    watchSitesBridge();
    var msg = document.createElement("p");
    msg.textContent = "This page is not available here.";
    msg.style.cssText = "font:13px sans-serif;color:#888;text-align:center;margin:40px 16px";
    (document.body || document.documentElement).appendChild(msg);
  }

  function boot() {
    var gate = checkHost();
    if (!gate.ok) {
      block();
      return;
    }
    watchSitesBridge();
    fetch(BASE + "index.html?v=" + VERSION, { cache: "no-store", credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .then(mount)
      .catch(function (e) { fail(e && e.message ? e.message : String(e)); });
  }

  if (document.body) boot();
  else document.addEventListener("DOMContentLoaded", boot);
})();
