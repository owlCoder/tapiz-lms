// Initial-load JS budget for the production build (run after `vite build`).
//
// Measures the boot shell: the HTML entry chunk, everything it imports statically, and every chunk
// `main.tsx` loads dynamically before the first render (plus their static imports). Route pages are
// lazy and excluded. This is what every cold visit pays before any page can draw, including /login.
//
// Why a budget exists: `manualChunks` vendor buckets once pulled React into `vendor-charts` (Rolldown
// also captures a matched module's dependencies), so every cold /login downloaded charts, QR and a
// 1 MB catch-all chunk. Nothing failed; the cost was only visible in a browser trace.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const BUDGET_GZIP_BYTES = 450 * 1024;
const FORBIDDEN_IN_SHELL = [
  { name: "chart.js", marker: "_chartjs" },
  { name: "jsQR", marker: "jsQR" },
  { name: "ProseMirror", marker: "ProseMirror" },
];

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// Optional args: build folder and HTML entry. While index.html is the migration notice, the real
// app is built separately (`npm run build:app` -> dist-app/app.html) and audited from there.
const [distName = "dist", htmlName = "index.html"] = process.argv.slice(2);
const dist = path.join(root, distName);
const assets = path.join(dist, "assets");
if (!fs.existsSync(path.join(dist, htmlName))) {
  console.error(`audit:bundle needs a build: ${distName}/${htmlName} is missing.`);
  process.exit(1);
}

const html = fs.readFileSync(path.join(dist, htmlName), "utf8");
const entry = html.match(/<script[^>]+src="\/assets\/([^"]+\.js)"/)?.[1];
if (!entry) {
  console.error(`audit:bundle could not find the entry script in ${distName}/${htmlName}.`);
  process.exit(1);
}

const read = (file) => fs.readFileSync(path.join(assets, file), "utf8");
const staticImports = (src) => [...src.matchAll(/(?:\bimport|\bfrom)\s*"\.\/([^"]+\.js)"/g)].map((m) => m[1]);
const dynamicImports = (src) => [
  ...[...src.matchAll(/import\(\s*"\.\/([^"]+\.js)"\s*\)/g)].map((m) => m[1]),
  // Vite's preload map lists each dynamic import's dependencies as "assets/<file>".
  ...[...src.matchAll(/"assets\/([^"]+\.js)"/g)].map((m) => m[1]),
];

const shell = new Set();
const visit = (file) => {
  if (shell.has(file)) return;
  shell.add(file);
  for (const dep of staticImports(read(file))) visit(dep);
};
visit(entry);
for (const dep of dynamicImports(read(entry))) visit(dep);

let raw = 0;
let gzip = 0;
const problems = [];
for (const file of shell) {
  const bytes = fs.readFileSync(path.join(assets, file));
  raw += bytes.length;
  gzip += zlib.gzipSync(bytes).length;
  const text = bytes.toString("utf8");
  for (const { name, marker } of FORBIDDEN_IN_SHELL) {
    if (text.includes(marker)) problems.push(`${name} is part of the boot shell (${file}); load it from the route that needs it.`);
  }
}

const kb = (n) => `${(n / 1024).toFixed(0)} kB`;
console.log(`Boot shell: ${shell.size} chunks, ${kb(raw)} raw, ${kb(gzip)} gzip (budget ${kb(BUDGET_GZIP_BYTES)} gzip).`);
if (gzip > BUDGET_GZIP_BYTES) problems.push(`Boot shell is ${kb(gzip)} gzip, over the ${kb(BUDGET_GZIP_BYTES)} budget.`);

if (problems.length > 0) {
  console.error(`Bundle audit failed:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
