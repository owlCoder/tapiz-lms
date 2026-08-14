// Fails when text is sized in px. The accessibility font-scale setting (Settings →
// Accessibility) works by changing the root font-size, so px literals are frozen and
// silently ignore it. Use the rem steps in index.css's @theme instead: text-3xs (10px),
// text-2xs (11px), text-xs (12), text-xs-plus (13), text-sm (14), text-sm-plus (15)…
import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve(process.cwd(), "src");

// Decorative display type that is intentionally fluid (clamp/vw) rather than
// scaled, plus the selectors that define the root accessibility scale itself.
const ALLOWED = [
  /html\[data-a11y-font/,
  /clamp\(/,
];

// The document editor renders a WYSIWYG A4 sheet (fixed mm page geometry) that must
// match the generated PDF exactly, so its type is deliberately px and must not scale.
//
// Slides are the same case: a deck is authored in a fixed 1920x1080 coordinate space
// (see features/slides/models/geometry.ts) and every element is a canvas object, not
// document text. Scaling type by user preference would reflow a slide away from the
// geometry it was authored in and from its export. Font-scale must not reach it.
const ALLOWED_FILES = [
  path.join("editor", "documentSheet.css"),
  path.join("slides", "styles", "slides.css"),
  path.join("slides", "components", "useDeckEditorManager.ts"),
];

const PATTERNS = [
  { re: /\btext-\[[0-9.]+px\]/g, what: "px text utility" },
  { re: /fontSize:\s*["'`][0-9.]+px/g, what: "inline px fontSize" },
  { re: /font-size:\s*[0-9.]+px/g, what: "px font-size" },
];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return /\.(tsx?|css)$/.test(e.name) ? [p] : [];
  });
}

/** Strips comments so prose *about* the old px syntax is not reported as a use of it. */
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:])\/\/.*$/gm, (m, p) => p + " ".repeat(Math.max(0, m.length - p.length)));
}

const violations = [];
for (const file of walk(SRC)) {
  if (ALLOWED_FILES.some((suffix) => file.endsWith(suffix))) continue;
  const lines = stripComments(fs.readFileSync(file, "utf8")).split("\n");
  let inRootFontScaleBlock = false;
  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (/^html\[data-a11y-font=/.test(trimmed)) inRootFontScaleBlock = true;

    const allowedRootScaleDeclaration =
      inRootFontScaleBlock && /font-size:\s*[0-9.]+px/.test(line);
    if (!allowedRootScaleDeclaration && !ALLOWED.some((re) => re.test(line))) {
      for (const { re, what } of PATTERNS) {
        for (const m of line.matchAll(re)) {
          violations.push(`${path.relative(process.cwd(), file)}:${i + 1}  ${what}: ${m[0]}`);
        }
      }
    }

    if (inRootFontScaleBlock && trimmed === "}") inRootFontScaleBlock = false;
  });
}

if (violations.length > 0) {
  console.error(`Found ${violations.length} px-sized text declaration(s); these ignore the accessibility font-scale setting.\n`);
  console.error(violations.join("\n"));
  console.error("\nUse a rem-based step (text-3xs/2xs/xs/xs-plus/sm/sm-plus/base…) or a rem arbitrary value.");
  process.exit(1);
}
console.log("audit:font-scale — no px-sized text found.");
