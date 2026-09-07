import assert from "node:assert/strict";
import { test } from "node:test";

// config.ts eagerly reads other required env vars (e.g. JWT_SECRET) at module load,
// unrelated to the runtime-ownership logic under test here.
process.env.JWT_SECRET ??= "test-secret";
// eslint-disable-next-line @typescript-eslint/no-require-imports -- avoid top-level await under the CJS test runner
const { resolveRuntimeOwnership, shouldStartBackgroundWorkers } = require("../src/shared/config") as typeof import("../src/shared/config");

function env(overrides: Partial<NodeJS.ProcessEnv>): NodeJS.ProcessEnv {
  return { ...overrides } as NodeJS.ProcessEnv;
}

test("dev-mode carve-out: both vars fully unset in non-production is write-authoritative", () => {
  const result = resolveRuntimeOwnership(env({ NODE_ENV: "test" }));
  assert.equal(result.isWriteAuthoritative, true);
  assert.equal(result.runtimeKind, null);
  assert.equal(result.activeWriteRuntime, null);
});

test("matched pair (vps/vps) is write-authoritative", () => {
  const result = resolveRuntimeOwnership(env({ NODE_ENV: "production", RUNTIME_KIND: "vps", ACTIVE_WRITE_RUNTIME: "vps" }));
  assert.equal(result.isWriteAuthoritative, true);
});

test("matched pair (serverless/serverless) is write-authoritative", () => {
  const result = resolveRuntimeOwnership(env({ NODE_ENV: "production", RUNTIME_KIND: "serverless", ACTIVE_WRITE_RUNTIME: "serverless" }));
  assert.equal(result.isWriteAuthoritative, true);
});

test("mismatched pair (standby) is not write-authoritative", () => {
  const result = resolveRuntimeOwnership(env({ NODE_ENV: "production", RUNTIME_KIND: "serverless", ACTIVE_WRITE_RUNTIME: "vps" }));
  assert.equal(result.isWriteAuthoritative, false);
});

test("production with RUNTIME_KIND missing is standby (fail-closed)", () => {
  const result = resolveRuntimeOwnership(env({ NODE_ENV: "production", ACTIVE_WRITE_RUNTIME: "vps" }));
  assert.equal(result.isWriteAuthoritative, false);
  assert.equal(result.runtimeKind, null);
});

test("production with ACTIVE_WRITE_RUNTIME missing is standby (fail-closed)", () => {
  const result = resolveRuntimeOwnership(env({ NODE_ENV: "production", RUNTIME_KIND: "vps" }));
  assert.equal(result.isWriteAuthoritative, false);
});

test("production with both missing is standby (fail-closed, no dev carve-out)", () => {
  const result = resolveRuntimeOwnership(env({ NODE_ENV: "production" }));
  assert.equal(result.isWriteAuthoritative, false);
});

test("invalid RUNTIME_KIND value is standby (fail-closed)", () => {
  const result = resolveRuntimeOwnership(env({ NODE_ENV: "production", RUNTIME_KIND: "banana", ACTIVE_WRITE_RUNTIME: "vps" }));
  assert.equal(result.isWriteAuthoritative, false);
  assert.equal(result.runtimeKind, null);
});

test("non-production with only one var set is standby (catches a typo'd local env)", () => {
  const result = resolveRuntimeOwnership(env({ NODE_ENV: "test", RUNTIME_KIND: "vps" }));
  assert.equal(result.isWriteAuthoritative, false);
});

test("non-production with an invalid value is standby (catches a typo'd local env)", () => {
  const result = resolveRuntimeOwnership(env({ NODE_ENV: "test", RUNTIME_KIND: "vps", ACTIVE_WRITE_RUNTIME: "banana" }));
  assert.equal(result.isWriteAuthoritative, false);
});

test("shouldStartBackgroundWorkers requires both write-authoritative and DISABLE_BACKGROUND_WORKERS unset", () => {
  assert.equal(shouldStartBackgroundWorkers(env({ NODE_ENV: "test" })), true);
  assert.equal(shouldStartBackgroundWorkers(env({ NODE_ENV: "test", DISABLE_BACKGROUND_WORKERS: "true" })), false);
  assert.equal(
    shouldStartBackgroundWorkers(env({ NODE_ENV: "production", RUNTIME_KIND: "serverless", ACTIVE_WRITE_RUNTIME: "vps" })),
    false,
  );
  assert.equal(
    shouldStartBackgroundWorkers(env({ NODE_ENV: "production", RUNTIME_KIND: "vps", ACTIVE_WRITE_RUNTIME: "vps" })),
    true,
  );
});
