// Fails when src contains orphan modules (files nothing imports) so dead code
// cannot silently accumulate. Entry points and test files are expected orphans.
import { execSync } from "node:child_process";

const ALLOWED = [
  /^main\.tsx$/,
  /\.d\.ts$/,
  /\.test\.(ts|tsx)$/,
  // Web workers are loaded through `new URL(...)`, which madge does not follow.
  /\.worker\.ts$/,
];

let output = "";
try {
  output = execSync("npx madge --extensions ts,tsx --orphans src", {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
} catch (error) {
  console.error("madge failed:", error.message);
  process.exit(1);
}

const orphans = output
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("Processed") && !line.startsWith("-"))
  .filter((line) => !ALLOWED.some((pattern) => pattern.test(line)));

if (orphans.length > 0) {
  console.error(`Dead-code audit failed — ${orphans.length} orphan module(s):`);
  for (const orphan of orphans) console.error(`  ${orphan}`);
  console.error("Delete the file(s) or wire them up; test files and main.tsx are allowed.");
  process.exit(1);
}

console.log("Dead-code audit passed (no orphan modules).");
