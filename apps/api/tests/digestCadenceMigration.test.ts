import { test } from "node:test";
import assert from "node:assert/strict";
import type { AssistantEmailPreferencesUpdate } from "../src/Domain/repositories/assistant/IAssistantRepository";

// `AssistantAccountService` pulls in `shared/config`, which requires this at import time.
process.env.JWT_SECRET = "test-secret";

/**
 * The compatibility contract between the deprecated `weeklyDigestEmailEnabled` boolean and the new
 * `digestCadence` (#71).
 *
 * Both columns exist during the rollout, so the invariant under test is that they can never
 * disagree — whichever field a client sends, the service writes both.
 */

function buildService() {
  const writes: AssistantEmailPreferencesUpdate[] = [];
  const repo = {
    updateEmailPreferences: async (_id: number, data: AssistantEmailPreferencesUpdate) => {
      writes.push(data);
      return { ok: true as const, value: undefined };
    },
    getEmailPreferences: async () => ({
      ok: true as const,
      value: {
        sessionSummaryEmailEnabled: true,
        weeklyDigestEmailEnabled: false,
        digestCadence: "off" as const,
      },
    }),
  };
  return { repo, writes };
}

async function makeService(repo: unknown) {
  const { AssistantAccountService } = await import(
    "../src/Application/services/auth/account/AssistantAccountService"
  );
  return new AssistantAccountService(repo as never, {} as never);
}

test("choosing 'weekly' also sets the legacy boolean true, so the two columns agree", async () => {
  const { repo, writes } = buildService();
  const service = await makeService(repo);

  await service.updateEmailPreferences(1, { digestCadence: "weekly" });

  assert.deepEqual(writes, [{ digestCadence: "weekly", weeklyDigestEmailEnabled: true }]);
});

test("choosing 'daily' clears the legacy boolean — it only ever meant *weekly* opt-in", async () => {
  const { repo, writes } = buildService();
  const service = await makeService(repo);

  await service.updateEmailPreferences(1, { digestCadence: "daily" });

  assert.deepEqual(writes, [{ digestCadence: "daily", weeklyDigestEmailEnabled: false }]);
});

test("choosing 'off' clears both", async () => {
  const { repo, writes } = buildService();
  const service = await makeService(repo);

  await service.updateEmailPreferences(1, { digestCadence: "off" });

  assert.deepEqual(writes, [{ digestCadence: "off", weeklyDigestEmailEnabled: false }]);
});

test("a legacy client sending weeklyDigestEmailEnabled=true is mapped to the weekly cadence", async () => {
  // This is the path that keeps an already-opted-in assistant working without a client update.
  const { repo, writes } = buildService();
  const service = await makeService(repo);

  await service.updateEmailPreferences(1, { weeklyDigestEmailEnabled: true });

  assert.deepEqual(writes, [{ weeklyDigestEmailEnabled: true, digestCadence: "weekly" }]);
});

test("a legacy client sending weeklyDigestEmailEnabled=false is mapped to 'off'", async () => {
  const { repo, writes } = buildService();
  const service = await makeService(repo);

  await service.updateEmailPreferences(1, { weeklyDigestEmailEnabled: false });

  assert.deepEqual(writes, [{ weeklyDigestEmailEnabled: false, digestCadence: "off" }]);
});

test("digestCadence wins when a client sends both, rather than the two fighting", async () => {
  const { repo, writes } = buildService();
  const service = await makeService(repo);

  await service.updateEmailPreferences(1, { digestCadence: "daily", weeklyDigestEmailEnabled: true });

  assert.deepEqual(writes, [{ digestCadence: "daily", weeklyDigestEmailEnabled: false }]);
});

test("an unrelated preference is written without touching either digest field", async () => {
  const { repo, writes } = buildService();
  const service = await makeService(repo);

  await service.updateEmailPreferences(1, { sessionSummaryEmailEnabled: false });

  assert.deepEqual(writes, [{ sessionSummaryEmailEnabled: false }]);
});

test("an empty patch writes nothing at all", async () => {
  const { repo, writes } = buildService();
  const service = await makeService(repo);

  const result = await service.updateEmailPreferences(1, {});

  assert.equal(result.ok, true);
  assert.deepEqual(writes, []);
});

test("toDigestCadence: a value the CHECK constraint predates falls back to 'off', never throws", async () => {
  // Failing closed matters here: an unexpected column value must mean "send no mail", not a 500 in
  // the middle of a cron run.
  const { toDigestCadence } = await import("../src/Domain/models/DigestCadence");

  assert.equal(toDigestCadence("weekly"), "weekly");
  assert.equal(toDigestCadence("daily"), "daily");
  assert.equal(toDigestCadence("off"), "off");
  assert.equal(toDigestCadence("monthly"), "off");
  assert.equal(toDigestCadence(""), "off");
  assert.equal(toDigestCadence(null), "off");
  assert.equal(toDigestCadence(undefined), "off");
});
