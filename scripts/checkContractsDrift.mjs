// Cross-platform replacement for the old `git diff --exit-code && test -z "$(git status ...)"`
// shell pipeline, which only worked under POSIX shells. Run after contract generation.
import { execFileSync } from "node:child_process";

const TYPESCRIPT_GENERATED_DIRS = [
  "apps/api/openapi",
  "packages/sdk/typescript/src/generated",
];
const ALL_GENERATED_DIRS = [
  ...TYPESCRIPT_GENERATED_DIRS,
  "packages/sdk/android/src/main/kotlin/generated",
  "packages/sdk/generator/generated",
];

const typescriptOnly = process.argv.slice(2).includes("--typescript-only");
const generatedDirs = typescriptOnly ? TYPESCRIPT_GENERATED_DIRS : ALL_GENERATED_DIRS;

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" });
}

const modified = git(["diff", "--name-only", "--", ...generatedDirs]).trim();
const untracked = git(["status", "--porcelain", "--untracked-files=all", "--", ...generatedDirs]).trim();

if (modified || untracked) {
  console.error(`${typescriptOnly ? "TypeScript contract" : "Contract"} generation drift detected — generated output is out of date with committed sources.`);
  if (modified) console.error("\nModified (tracked) files:\n" + modified);
  if (untracked) console.error("\nUntracked/changed files:\n" + untracked);
  console.error(`\nRun \`npm run ${typescriptOnly ? "generate:contracts:ts" : "generate:contracts"}\` locally and commit the result.`);
  process.exit(1);
}
