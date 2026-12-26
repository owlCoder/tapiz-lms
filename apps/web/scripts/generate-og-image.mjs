// Renders public/og-image.png (the 1200x630 social preview). Run: node scripts/generate-og-image.mjs
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const font = (name) =>
  `data:font/woff2;base64,${readFileSync(new URL(`../../../packages/ui/assets/fonts/${name}`, import.meta.url)).toString("base64")}`;

// Same geometry as src/shared/components/ui/LmsMark.tsx.
const pills = [
  "M12 13L21 16", "M36 13L27 16",
  "M12 22L21 25", "M36 22L27 25",
  "M12 31L21 34", "M36 31L27 34",
];
const mark = `<svg width="96" height="96" viewBox="0 0 48 48">
  <rect width="48" height="48" rx="12" fill="#101112"/>
  ${pills.map((d, i) => `<path d="${d}" fill="none" stroke="${i === 3 ? "#c6ff3d" : "#fff"}" stroke-width="5.6" stroke-linecap="round"/>`).join("")}
</svg>`;

const html = `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: Geist; src: url(${font("geist-latin-wght-normal.woff2")}); font-weight: 100 900; }
  @font-face { font-family: GeistExt; src: url(${font("geist-latin-ext-wght-normal.woff2")}); font-weight: 100 900; }
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; padding: 72px 80px; display: flex; flex-direction: column;
         background: #f4f4ef; color: #101112; font-family: Geist, GeistExt, sans-serif; }
  header { display: flex; align-items: center; gap: 24px; font-size: 40px; font-weight: 700; }
  h1 { margin-top: auto; max-width: 940px; font-size: 76px; line-height: 1.08; letter-spacing: -0.03em; font-weight: 750; }
  .track { display: flex; gap: 10px; margin-top: 48px; }
  .track span { height: 18px; flex: 1; border-radius: 9px; background: #101112; }
  .track span.now { background: #c6ff3d; outline: 3px solid #101112; }
  .track span.next { background: #d9dad2; }
  footer { margin-top: 28px; font-size: 26px; color: #55584f; }
</style>
<header>${mark}<span>Tapiz LMS</span></header>
<h1>Predmeti, prisustvo i ocene na jednom mestu.</h1>
<div class="track">${Array.from({ length: 15 }, (_, i) => `<span class="${i < 8 ? "" : i === 8 ? "now" : "next"}"></span>`).join("")}</div>
<footer>Powered by Stative Software Solutions</footer>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: new URL("../public/og-image.png", import.meta.url).pathname });
await browser.close();
