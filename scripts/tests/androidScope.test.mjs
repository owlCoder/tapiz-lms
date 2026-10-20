import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../checkAndroidUnchanged.mjs");

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "tapiz-android-scope-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  git(cwd, "init", "-q");
  git(cwd, "config", "user.email", "test@example.invalid");
  git(cwd, "config", "user.name", "Contract scope test");
  fs.mkdirSync(path.join(cwd, "apps/android"), { recursive: true });
  fs.writeFileSync(path.join(cwd, "apps/android/README.md"), "baseline\n");
  fs.mkdirSync(path.join(cwd, "packages/sdk/generator/generated"), { recursive: true });
  fs.writeFileSync(path.join(cwd, "packages/sdk/generator/generated/openapi.android.json"), "{}\n");
  git(cwd, "add", ".");
  git(cwd, "commit", "-qm", "base");
  return { cwd, base: git(cwd, "rev-parse", "HEAD").trim() };
}

function run(cwd, ...args) {
  return spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8" });
}

test("Android guard requires a resolvable explicit base", (t) => {
  const { cwd } = fixture(t);
  assert.notEqual(run(cwd).status, 0);
  const missing = run(cwd, "--base", "does-not-exist");
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /does not resolve to a commit/);
});

test("Android guard passes with no Android changes", (t) => {
  const { cwd, base } = fixture(t);
  const result = run(cwd, "--base", base);
  assert.equal(result.status, 0, result.stderr);
});

test("Android guard allows changes outside Android client outputs", (t) => {
  const { cwd, base } = fixture(t);
  fs.mkdirSync(path.join(cwd, "apps/api"), { recursive: true });
  fs.writeFileSync(path.join(cwd, "apps/api/contract.ts"), "typescript-only\n");
  const result = run(cwd, "--base", base);
  assert.equal(result.status, 0, result.stderr);
});

test("Android guard catches staged, unstaged, and untracked Android changes", (t) => {
  for (const state of ["staged", "unstaged", "untracked"]) {
    const { cwd, base } = fixture(t);
    const file = path.join(cwd, "apps/android/Change.kt");
    fs.writeFileSync(file, `${state}\n`);
    if (state === "staged") git(cwd, "add", "apps/android/Change.kt");
    const result = run(cwd, "--base", base);
    assert.notEqual(result.status, 0, state);
    assert.match(result.stderr, /apps\/android\/Change\.kt/);
  }
});

test("Android guard catches committed changes relative to the base", (t) => {
  const { cwd, base } = fixture(t);
  fs.writeFileSync(path.join(cwd, "apps/android/README.md"), "changed\n");
  git(cwd, "add", "apps/android/README.md");
  git(cwd, "commit", "-qm", "android change");
  const result = run(cwd, "--base", base);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /apps\/android\/README\.md/);
});

test("Android guard covers the filtered Android OpenAPI spec", (t) => {
  const { cwd, base } = fixture(t);
  fs.writeFileSync(path.join(cwd, "packages/sdk/generator/generated/openapi.android.json"), "changed\n");
  const result = run(cwd, "--base", base);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /packages\/sdk\/generator\/generated\/openapi\.android\.json/);
});
