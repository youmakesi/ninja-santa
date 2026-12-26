/* build.mjs — assembles the Perchance panel (index.html) from src/.
   Pure ES module: no framework imports, so it runs in node (via build-node.mjs)
   and from a data: URL import in the browser/worker.

   parts: { css, body, js: [ ...module sources in load order ] }
   The body is Perchance text, so stray [ ] { } are escaped;
   the <style> block and the <script> block are passed through untouched. */

export function escapePerchance(text) {
  return text.replace(/(?<!\\)([\[\]{}])/g, "\\$1");
}

export function buildPanel(parts) {
  const css = String(parts.css).replace(/\s+$/, "");
  const body = escapePerchance(String(parts.body).replace(/\s+$/, ""));
  const js = (parts.js || []).map(function (s) { return String(s).replace(/\s+$/, ""); }).join("\n\n");
  return "<style>\n" + css + "\n</style>\n\n" + body + "\n\n<script>\n" + js + "\n</script>\n";
}
