// Guard a TypeScript-only contract generation change against accidental Android diffs.
// Pass the reviewed branch point explicitly, for example:
//   node scripts/checkAndroidUnchanged.mjs --base origin/main
import { execFileSync } from "node:child_process";

const ANDROID_PATHS = [
  "apps/android",
  "apps/android-admin",
  "packages/sdk/android",
  "packages/sdk/generator/generated/openapi.android.json",
];

function fail(message) {
  console.error(`Android unchanged check failed: ${message}`);
  process.exit(1);
}

function git(args) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

const args = process.argv.slice(2);
let base;
for (let i = 0; i < args.length; i += 1) {
  if (args[i] !== "--base" || !args[i + 1] || args[i + 1].startsWith("--")) {
    fail("usage: node scripts/checkAndroidUnchanged.mjs --base <git-ref>");
  }
  if (base !== undefined) fail("provide --base only once");
  base = args[++i];
}
if (!base) fail("--base <git-ref> is required");

try {
  git(["rev-parse", "--verify", "--quiet", `${base}^{commit}`]);
} catch {
  fail(`base ref '${base}' does not resolve to a commit`);
}

let tracked;
let untracked;
try {
  tracked = git(["diff", "--name-only", "-z", base, "--", ...ANDROID_PATHS]);
  untracked = git(["ls-files", "--others", "--exclude-standard", "-z", "--", ...ANDROID_PATHS]);
} catch {
  fail("could not compare against the base ref (run from a Git working tree)");
}

const changed = [...new Set(`${tracked}${untracked}`.split("\0").filter(Boolean))].sort();
if (changed.length) {
  console.error("Android files differ from the supplied base ref:");
  for (const file of changed) console.error(`- ${file}`);
  process.exit(1);
}

console.log(`Android unchanged from ${base} (${ANDROID_PATHS.join(", ")}).`);
