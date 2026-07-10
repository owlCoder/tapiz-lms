// One-off: repair double-encoded (UTF-8 read as latin1) strings in locale JSONs.
// Signature: U+00C2–U+00C5 lead byte char followed by a U+0080–U+00BF continuation char.
import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

const sig = /[Â-Å][-¿]/;

function fixStr(s) {
  if (!sig.test(s)) return s;
  const rev = Buffer.from(s, "latin1").toString("utf8");
  if (rev.includes("�")) return s; // not a clean double-encoding, leave as-is
  return rev;
}

let totalFiles = 0;
let totalStrings = 0;

function walk(o) {
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === "string") {
      const f = fixStr(v);
      if (f !== v) {
        o[k] = f;
        totalStrings++;
      }
    } else if (v && typeof v === "object") {
      walk(v);
    }
  }
}

const root = "src/i18n/locales";
for (const loc of readdirSync(root)) {
  const dir = join(root, loc);
  if (!statSync(dir).isDirectory()) continue;
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".json")) continue;
    const p = join(dir, f);
    const raw = readFileSync(p, "utf8");
    if (!sig.test(raw)) continue;
    const j = JSON.parse(raw);
    const before = totalStrings;
    walk(j);
    if (totalStrings > before) {
      writeFileSync(p, JSON.stringify(j, null, 2) + "\n", "utf8");
      console.log(p, "fixed", totalStrings - before, "strings");
      totalFiles++;
    }
  }
}
console.log("files:", totalFiles, "strings:", totalStrings);
