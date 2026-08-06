import { execFileSync } from "node:child_process";
import path from "node:path";
import { canonicalizeFilesManifest } from "./canonicalizeFiles.js";

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "..");
const SPEC = path.join(ROOT, "apps", "api", "openapi", "openapi.json");
const OUT_DIR = path.join(ROOT, "packages", "sdk", "typescript", "src", "generated");
const CONFIG = path.join(import.meta.dirname, "..", "config", "typescript-axios.config.json");
const CLI = path.join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "openapi-generator-cli.cmd" : "openapi-generator-cli");

execFileSync(
  CLI,
  ["generate", "-i", SPEC, "-g", "typescript-axios", "-o", OUT_DIR, "-c", CONFIG, "--skip-validate-spec"],
  { stdio: "inherit", shell: process.platform === "win32" },
);

canonicalizeFilesManifest(OUT_DIR);

console.log(`TypeScript SDK generated to ${OUT_DIR}`);
