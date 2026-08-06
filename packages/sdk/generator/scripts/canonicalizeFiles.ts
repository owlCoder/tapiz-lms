import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export function canonicalizeFilesManifest(outDir: string): void {
  const manifestPath = path.join(outDir, ".openapi-generator", "FILES");
  const entries = readFileSync(manifestPath, "utf8")
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean)
    .sort();
  writeFileSync(manifestPath, `${entries.join("\n")}\n`, "utf8");
}
