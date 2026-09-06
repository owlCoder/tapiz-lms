import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = {
  androidSubjects: "packages/sdk/android/src/main/kotlin/generated/src/main/kotlin/rs/tapizlms/sdk/generated/apis/SubjectsApi.kt",
  webSubjectSelector: "apps/web/src/shared/components/ui/forms/SubjectSelector.tsx",
};

const read = (key) => fs.readFileSync(path.join(root, files[key]), "utf8");
const checks = [
  ["android subject route", read("androidSubjects"), '@GET("subjects/my")'],
  ["web subject persistence keys", read("webSubjectSelector"), "tapiz:selected-subject"],
];

const missing = checks.filter(([, source, expected]) => !source.includes(expected));
if (missing.length) {
  console.error("Client contract checks failed:");
  for (const [name, , expected] of missing) console.error(`- ${name}: missing ${expected}`);
  process.exit(1);
}

console.log(`Client contract checks passed (${checks.length} cross-domain assertions).`);
