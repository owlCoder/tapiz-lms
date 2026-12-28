// Renders the raster copies of public/icon.svg: og-image.png (the 1200x630 social preview),
// email-logo.png (mail clients drop SVG) and apple-touch-icon.png. Run: node scripts/generate-og-image.mjs
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const font = (name) =>
  `data:font/woff2;base64,${readFileSync(new URL(`../../../packages/ui/assets/fonts/${name}`, import.meta.url)).toString("base64")}`;

// Same geometry as src/shared/components/ui/LmsMark.tsx.
const mark = readFileSync(new URL("../public/icon.svg", import.meta.url), "utf8").replace("<svg ", '<svg width="96" height="96" ');

const html = `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: Geist; src: url(${font("geist-latin-wght-normal.woff2")}); font-weight: 100 900; }
  @font-face { font-family: GeistExt; src: url(${font("geist-latin-ext-wght-normal.woff2")}); font-weight: 100 900; }
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; padding: 72px 80px; display: flex; flex-direction: column;
         background: #f5f6f7; color: #101112; font-family: Geist, GeistExt, sans-serif; }
  header { display: flex; align-items: center; gap: 24px; font-size: 40px; font-weight: 700; }
  h1 { margin-top: auto; max-width: 940px; font-size: 76px; line-height: 1.08; letter-spacing: -0.03em; font-weight: 750; }
  .accent { width: 160px; height: 18px; margin-top: 48px; border-radius: 9px; background: #3d5a80; }
  footer { margin-top: 28px; font-size: 26px; color: #525866; }
</style>
<header>${mark}<span>Tapiz LMS</span></header>
<h1>Predmeti, prisustvo i bodovi.</h1>
<div class="accent"></div>
<footer>Powered by Stative Software Solutions</footer>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: new URL("../public/og-image.png", import.meta.url).pathname });

const icon = readFileSync(new URL("../public/icon.svg", import.meta.url), "utf8");
async function raster(name, size, svg, transparent) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: new URL(`../public/${name}`, import.meta.url).pathname, omitBackground: transparent });
}
// Twice the 40px it is shown at. The home screen icon stays square: iOS rounds it itself.
await raster("email-logo.png", 80, icon, true);
await raster("apple-touch-icon.png", 180, icon.replace(' rx="15"', ""), false);
await browser.close();
