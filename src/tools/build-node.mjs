// build-node.mjs — node runner for the panel build.
//   node src/tools/build-node.mjs
// Reads the src/ tree, writes index.html + panel.html (Byte-exact same
// assembly the browser session uses through build.mjs).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPanel } from "./build.mjs";

export const ORDER = ["util.js", "audio.js", "playlist.js", "runner.js", "clip.js", "main.js"];
export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const readSrc = (p) => fs.readFileSync(path.join(root, "src", p), "utf8");

export function panelNow() {
  return buildPanel({
    css: readSrc("style.css"),
    body: readSrc("body.html"),
    js: ORDER.map(readSrc)
  });
}

if (process.argv[1] && process.argv[1].endsWith("build-node.mjs")) {
  const panel = panelNow();
  fs.writeFileSync(path.join(root, "index.html"), panel);
  fs.writeFileSync(path.join(root, "panel.html"), panel);
  console.log("built index.html + panel.html:", panel.length, "bytes");
}
