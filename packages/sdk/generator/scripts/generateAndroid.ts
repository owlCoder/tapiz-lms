import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { canonicalizeFilesManifest } from "./canonicalizeFiles.js";

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "..");
const SPEC = path.join(import.meta.dirname, "..", "generated", "openapi.android.json");
const OUT_DIR = path.join(ROOT, "packages", "sdk", "android", "src", "main", "kotlin", "generated");
const CONFIG = path.join(import.meta.dirname, "..", "config", "kotlin-retrofit2.config.json");
const CLI = path.join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "openapi-generator-cli.cmd" : "openapi-generator-cli");

execFileSync(CLI, ["generate", "-i", SPEC, "-g", "kotlin", "-o", OUT_DIR, "-c", CONFIG, "--skip-validate-spec"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

canonicalizeFilesManifest(OUT_DIR);

/**
 * The `kotlin`/jvm-retrofit2 template emits a full standalone Gradle project (its own
 * build.gradle/settings.gradle/gradlew/buildscript). `packages/sdk/android` consumes only the
 * `src/main/kotlin` sources via its own `build.gradle.kts` (a real `com.android.library` module
 * included from `apps/android/settings.gradle.kts`) — the generator's own build scaffolding would
 * conflict with that, and its `src/test` suite depends on `kotlintest`, which isn't on the
 * library's classpath, so both are dropped after each regen.
 */
for (const name of ["build.gradle", "settings.gradle", "gradlew", "gradlew.bat", "gradle", "build", ".gradle", ".kotlin", "src/test"]) {
  rmSync(path.join(OUT_DIR, name), { recursive: true, force: true });
}

/**
 * openapi-generator writes files but never deletes them, so a source that stops being
 * generated (a dropped security scheme, a renamed model, an operation that loses its
 * `android` client target) lingers on disk and still compiles into the library. That is
 * how `auth/HttpBasicAuth.kt` survived after `basicAuth` was pruned from the filtered
 * spec — dead code shipped in the AAR, and a stale model can mask a real contract change.
 *
 * The generator's own `.openapi-generator/FILES` manifest lists exactly what this run
 * produced, so anything under the Kotlin source tree that isn't in it is stale and is
 * removed here. Scoped to `src/main/kotlin` so the hand-maintained module files that live
 * beside the generated tree (`build.gradle.kts` et al.) are never touched.
 */
const SOURCE_ROOT = path.join(OUT_DIR, "src", "main", "kotlin");
const manifestPath = path.join(OUT_DIR, ".openapi-generator", "FILES");

if (existsSync(manifestPath) && existsSync(SOURCE_ROOT)) {
  const generated = new Set(
    readFileSync(manifestPath, "utf8")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((entry) => path.resolve(OUT_DIR, entry)),
  );

  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((entry) => {
      const full = path.join(dir, entry);
      return statSync(full).isDirectory() ? walk(full) : [full];
    });

  const stale = walk(SOURCE_ROOT).filter((file) => !generated.has(path.resolve(file)));
  for (const file of stale) {
    rmSync(file, { force: true });
    console.log(`Removed stale generated file: ${path.relative(OUT_DIR, file)}`);
  }

  // The Kotlin template emits trailing KDoc spaces and an extra EOF newline for these
  // newly-expanded nullable request/error models. Normalize only those touched models so
  // regeneration stays clean without rewriting unchanged generated sources.
  for (const file of walk(SOURCE_ROOT).filter((candidate) => {
    const normalizedPath = candidate.replaceAll("\\", "/");
    return ["AuthRegister400Response.kt", "AuthLogin200Response.kt", "AuthLogin200ResponseOneOf1.kt", "AuthVerify2faRequest.kt", "AgendaMy200Response.kt", "AgendaMy200ResponseItemsInner.kt", "AgendaMy200ResponseItemsInnerTarget.kt"]
      .some(name => normalizedPath.endsWith(`models/${name}`)) || ["apis/AttendanceApi.kt", "apis/AgendaApi.kt"].some(suffix => normalizedPath.endsWith(suffix));
  })) {
    const source = readFileSync(file, "utf8");
    const normalized = source.replace(/[ \t]+$/gm, "").replace(/\n+$/u, "\n");
    if (normalized !== source) writeFileSync(file, normalized, "utf8");
  }

}

console.log(`Android SDK generated to ${OUT_DIR}`);

const attendanceDocPath = path.join(OUT_DIR, "docs", "AttendanceApi.md");
writeFileSync(attendanceDocPath, readFileSync(attendanceDocPath, "utf8").replace(/[ \t]+$/gm, ""), "utf8");

for (const name of readdirSync(path.join(OUT_DIR, "docs")).filter(name => name.startsWith("Agenda") && name.endsWith(".md"))) {
  const docPath = path.join(OUT_DIR, "docs", name);
  writeFileSync(docPath, readFileSync(docPath, "utf8").replace(/[ \t]+$/gm, "").replace(/\n+$/u, "\n"), "utf8");
}
