// Cross-platform replacement for the old `git diff --exit-code && test -z "$(git status ...)"`
// shell pipeline, which only worked under POSIX shells. Run after `npm run generate:contracts`.
import { execFileSync } from "node:child_process";

const GENERATED_DIRS = [
  "apps/api/openapi",
  "packages/sdk/typescript/src/generated",
  "packages/sdk/android/src/main/kotlin/generated",
  "packages/sdk/generator/generated",
];

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" });
}

const modified = git(["diff", "--name-only", "--", ...GENERATED_DIRS]).trim();
const untracked = git(["status", "--porcelain", "--untracked-files=all", "--", ...GENERATED_DIRS]).trim();

if (modified || untracked) {
  console.error("Contract generation drift detected — generated output is out of date with committed sources.");
  if (modified) console.error("\nModified (tracked) files:\n" + modified);
  if (untracked) console.error("\nUntracked/changed files:\n" + untracked);
  console.error("\nRun `npm run generate:contracts` locally and commit the result.");
  process.exit(1);
}
