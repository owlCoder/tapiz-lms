const fs = require("fs");
function esc(s) {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\$/g, "\\$");
}
const sr = require("./src/i18n/locales/sr/landing.json").footer;
const en = require("./src/i18n/locales/en/landing.json").footer;
let out = "";
function block(name, f) {
  out += "internal val " + name + " = TermsDocument(\n";
  out += '    title = "' + esc(f.termsTitle) + '",\n';
  out += '    intro = "' + esc(f.legalIntro) + '",\n';
  out += '    lastUpdated = "' + esc(f.lastUpdated || "") + '",\n';
  out += "    sections = listOf(\n";
  for (const s of f.termsSections) {
    out += '        TermsSection(\n            "' + esc(s.title) + '",\n            "' + esc(s.text) + '",\n        ),\n';
  }
  out += "    ),\n)\n\n";
}
block("SrTerms", sr);
block("EnTerms", en);
fs.writeFileSync("terms-gen.kt", out);
console.log("sections SR:", sr.termsSections.length, "EN:", en.termsSections.length, "chars:", out.length);
console.log("lastUpdated:", sr.lastUpdated, "|", en.lastUpdated);
