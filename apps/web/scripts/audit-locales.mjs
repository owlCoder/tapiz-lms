import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = join(process.cwd(), "src", "i18n", "locales");
// UTF-8 read as cp1252 ("â€”") or as Latin-1 ("â" + invisible C1 characters, e.g. a broken "—").
const mojibakePattern = /(Ã.|Â.|â€¦|â€”|â€|[âÃÅÄ][\u0080-¿])/;
const replacementPattern = /�/;
const controlPattern = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u0080-\u009F]/;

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

const PLURAL_SUFFIXES = ["zero", "one", "two", "few", "many", "other"];

// Categories reachable at counts a UI realistically renders. French, for
// example, declares `many` but only selects it from 1,000,000 up, so a missing
// `_many` there can never surface; Serbian `few` fires at 2, which can and did.
const REACHABLE_LIMIT = 10000;

const categoriesCache = new Map();
function pluralCategoriesFor(locale) {
  if (!categoriesCache.has(locale)) {
    let entry;
    try {
      const rules = new Intl.PluralRules(locale);
      const all = rules.resolvedOptions().pluralCategories;
      const reachable = new Set();
      for (let n = 0; n <= REACHABLE_LIMIT; n += 1) reachable.add(rules.select(n));
      entry = { all, required: all.filter((category) => reachable.has(category)) };
    } catch {
      entry = null;
    }
    categoriesCache.set(locale, entry);
  }
  return categoriesCache.get(locale);
}

// Collect base keys that use i18next plural suffixes, and which suffixes each has.
function collectPluralGroups(value, prefix, groups) {
  if (value === null || typeof value !== "object") return;
  if (Array.isArray(value)) return;

  const siblings = new Set(Object.keys(value));

  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof child === "string") {
      const match = /^(.*)_(zero|one|two|few|many|other)$/.exec(key);
      if (match) {
        const [, base, suffix] = match;
        const groupKey = prefix ? `${prefix}.${base}` : base;
        if (!groups.has(groupKey)) groups.set(groupKey, new Set());
        groups.get(groupKey).add(suffix);
        continue;
      }
      // i18next also accepts a suffix-less key as the singular form when
      // `<key>_other` exists alongside it (e.g. `descCount` + `descCount_other`).
      // Treat that bare key as providing `one` so it isn't reported as missing.
      if (siblings.has(`${key}_other`)) {
        const groupKey = path;
        if (!groups.has(groupKey)) groups.set(groupKey, new Set());
        groups.get(groupKey).add("one");
      }
    } else {
      collectPluralGroups(child, path, groups);
    }
  }
}

/**
 * Every `MessageCode` the API can emit must have an `errors.<CODE>` translation.
 *
 * Without this check a new backend code passes every existing audit and still reaches users as
 * the API's English dev-hint, because `useApiError` falls back to `body.message` — so the failure
 * mode is English text inside a translated UI, not a visibly broken key. The plural/mojibake
 * checks above only compare locale files against each other and cannot see that gap.
 *
 * Read from `errorCode.ts` by regex rather than by importing it: this script is plain Node with
 * no TS pipeline, and the catalog is a flat `const` object literal.
 */
function apiMessageCodes() {
  const catalog = join(process.cwd(), "..", "api", "src", "shared", "errorCode.ts");
  let source;
  try {
    source = readFileSync(catalog, "utf8");
  } catch {
    return null; // API workspace not checked out — skip rather than fail the web build.
  }
  const body = /export const MessageCode = \{([\s\S]*?)\n\} as const;/.exec(source);
  if (!body) return null;
  return new Set([...body[1].matchAll(/^\s+([A-Z][A-Z0-9_]*):/gm)].map((m) => m[1]));
}

const files = walk(root);
let normalizedCount = 0;
let pluralGroupsChecked = 0;
const issues = [];
const warnings = [];

for (const file of files) {
  const raw = readFileSync(file, "utf8");

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    issues.push(`${file}: invalid JSON (${error.message})`);
    continue;
  }

  // CLDR plural-category completeness: a key that uses plural suffixes must
  // define every category its locale's ruleset requires (e.g. Serbian needs
  // `few` for 2-4, not just `one`/`other`).
  const locale = relative(root, file).split(sep)[0];
  const localeInfo = pluralCategoriesFor(locale);
  if (!localeInfo) {
    issues.push(`${file}: unknown locale "${locale}" (no Intl.PluralRules data)`);
  } else {
    const { all, required } = localeInfo;
    const groups = new Map();
    collectPluralGroups(parsed, "", groups);
    for (const [base, suffixes] of groups) {
      pluralGroupsChecked += 1;
      const has = [...suffixes].map((s) => `_${s}`).join(", ");

      const missing = required.filter((category) => !suffixes.has(category));
      if (missing.length) {
        issues.push(
          `${file}: "${base}" is missing CLDR plural ${
            missing.length > 1 ? "categories" : "category"
          } ${missing
            .map((m) => `_${m}`)
            .join(", ")} required by locale "${locale}" (has ${has})`,
        );
      }

      // Declared by CLDR but only selected above REACHABLE_LIMIT: worth noting,
      // not worth failing a build over.
      const unreachable = all.filter(
        (category) => !required.includes(category) && !suffixes.has(category),
      );
      if (unreachable.length) {
        warnings.push(
          `${file}: "${base}" has no ${unreachable
            .map((m) => `_${m}`)
            .join(", ")} for locale "${locale}" (only selected above ${REACHABLE_LIMIT}, has ${has})`,
        );
      }
      const extra = [...suffixes].filter(
        (suffix) => PLURAL_SUFFIXES.includes(suffix) && !all.includes(suffix),
      );
      // Non-fatal: an unused category is dead weight i18next never reads, so it
      // cannot render wrong text the way a *missing* category does.
      if (extra.length) {
        warnings.push(
          `${file}: "${base}" defines ${extra
            .map((s) => `_${s}`)
            .join(", ")} which locale "${locale}" does not use (allowed: ${all
            .map((c) => `_${c}`)
            .join(", ")})`,
        );
      }
    }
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

const codes = apiMessageCodes();
let codesChecked = 0;
if (codes) {
  // Checked against the source locale only. The locale files are compared with each other by the
  // rest of this audit, so a code present here and missing in `sr` is already caught there.
  const sourceFile = join(root, "en", "common.json");
  const translated = new Set(Object.keys(JSON.parse(readFileSync(sourceFile, "utf8")).errors ?? {}));
  const untranslated = [...codes].filter((code) => !translated.has(code)).sort();
  codesChecked = codes.size;
  if (untranslated.length) {
    issues.push(
      `${sourceFile}: ${untranslated.length} API MessageCode(s) have no errors.* translation, ` +
        `so they reach users as the API's English dev-hint: ${untranslated.join(", ")}`,
    );
  }
}

console.log(`Locale files checked: ${files.length}`);
console.log(`Files normalized: ${normalizedCount}`);
console.log(`Plural key groups checked: ${pluralGroupsChecked}`);
console.log(`API MessageCodes checked: ${codesChecked}`);
if (warnings.length) {
  console.log(`Warnings (${warnings.length}, non-blocking):`);
  for (const warning of warnings) console.log(`- ${warning}`);
}
if (issues.length) {
  console.log("Issues:");
  for (const issue of issues) console.log(`- ${issue}`);
  process.exit(1);
}
console.log("Locale audit passed.");
