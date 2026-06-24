import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "..");
const SPEC = path.join(import.meta.dirname, "..", "generated", "openapi.android.json");
const OUT_DIR = path.join(ROOT, "packages", "sdk", "android", "src", "main", "kotlin", "generated");
const CONFIG = path.join(import.meta.dirname, "..", "config", "kotlin-retrofit2.config.json");
const CLI = path.join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "openapi-generator-cli.cmd" : "openapi-generator-cli");

execFileSync(CLI, ["generate", "-i", SPEC, "-g", "kotlin", "-o", OUT_DIR, "-c", CONFIG, "--skip-validate-spec"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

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

console.log(`Android SDK generated to ${OUT_DIR}`);
