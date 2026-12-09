// Bundles the preview into one self-contained HTML file (opens with a double-click).
import { build } from "esbuild";
import { writeFileSync } from "node:fs";
import path from "node:path";

const out = process.argv[2] ?? "../na-styk-kick-preview.html";
const res = await build({
  entryPoints: ["preview/main.tsx"],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  // The component lives in the app (../src): bundle exactly one React.
  alias: {
    react: path.resolve("node_modules/react"),
    "react-dom": path.resolve("node_modules/react-dom"),
  },
});
const js = res.outputFiles[0].text.replace(/<\/script/g, "<\\/script");

writeFileSync(
  out,
  `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Na Styk — Weszło.</title>
<style>
  html, body { margin: 0; height: 100%; background: #F5F6F9; }
  main { min-height: 100%; display: grid; place-items: center; align-content: center; gap: 40px; padding: 32px; box-sizing: border-box; }
  .logo { width: min(1100px, 92vw); height: auto; display: block; }
  button {
    font: 600 16px/1 "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
    color: #fff; background: #000D38; border: 0; border-radius: 10px;
    padding: 14px 22px; cursor: pointer;
  }
  button:hover { background: #0053FA; }
  button:focus-visible { outline: 3px solid #0053FA; outline-offset: 3px; }
</style>
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>
`,
);
console.log("wrote", out);
