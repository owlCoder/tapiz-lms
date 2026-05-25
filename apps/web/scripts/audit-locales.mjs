import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), "src", "i18n", "locales");
const mojibakePattern = /(Ã.|Â.|â€¦|â€”|â€)/;
const replacementPattern = /�/;
const controlPattern = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/;

function walk(dir) {
  const entries = readdirSync(dir);
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry);
    const s = statSync(full);
    if (s.isDirectory()) {
      files.push(...walk(full));
    } else if (s.isFile() && full.endsWith(".json")) {
      files.push(full);
    }
  }
  return files;
}

const files = walk(root);
let normalizedCount = 0;
const issues = [];

for (const file of files) {
  const raw = readFileSync(file, "utf8");

  try {
    JSON.parse(raw);
  } catch (error) {
    issues.push(`${file}: invalid JSON (${error.message})`);
    continue;
  }

  if (replacementPattern.test(raw)) {
    issues.push(`${file}: contains replacement character (�)`);
  }
  if (mojibakePattern.test(raw)) {
    issues.push(`${file}: contains mojibake-like sequence`);
  }
  if (controlPattern.test(raw)) {
    issues.push(`${file}: contains disallowed control character`);
  }

  const normalized = raw.normalize("NFC").replace(/\r\n/g, "\n");
  if (normalized !== raw) {
    writeFileSync(file, normalized, "utf8");
    normalizedCount += 1;
  }
}

console.log(`Locale files checked: ${files.length}`);
console.log(`Files normalized: ${normalizedCount}`);
if (issues.length) {
  console.log("Issues:");
  for (const issue of issues) console.log(`- ${issue}`);
  process.exit(1);
}
console.log("Locale audit passed.");
