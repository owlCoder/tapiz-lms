import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

/**
 * Notification snooze (#86). The badge count is muted while a snooze is active, but the
 * notifications themselves are untouched — nothing is deleted or marked read, so a student
 * loses no information by snoozing.
 */

const STUDENT_ID = 9;

function buildService(snoozedUntil: Date | null, unreadCount = 7) {
  const calls = { setSnoozedUntil: [] as (Date | null)[] };
  const repo = {
    getUnreadCount: async () => ({ ok: true, value: unreadCount }),
    getSnoozedUntil: async () => ({ ok: true, value: snoozedUntil }),
    setSnoozedUntil: async (_id: number, until: Date | null) => {
      calls.setSnoozedUntil.push(until);
      return { ok: true, value: undefined };
    },
    findAllByStudentPaged: async () => ({
      ok: true,
      value: { data: [{ id: 1 }], total: 1, page: 1, limit: 10, totalPages: 1 },
    }),
  };
  return { repo, calls };
}

async function makeService(repo: unknown) {
  const { NotificationBaseService } = await import("../src/Application/services/notification/NotificationBaseService");
  return new NotificationBaseService(repo as never, {} as never, {} as never, {} as never);
}

test("getUnreadCount: an active snooze mutes the badge to 0", async () => {
  const { repo } = buildService(new Date(Date.now() + 60 * 60 * 1000), 7);
  const service = await makeService(repo);

  const result = await service.getUnreadCount(STUDENT_ID);

  assert.equal(result.ok, true);
  assert.equal((result as { ok: true; value: number }).value, 0);
});

test("getUnreadCount: a lapsed snooze no longer mutes the badge", async () => {
  const { repo } = buildService(new Date(Date.now() - 60 * 60 * 1000), 7);
  const service = await makeService(repo);

  const result = await service.getUnreadCount(STUDENT_ID);

  assert.equal((result as { ok: true; value: number }).value, 7);
});

test("getUnreadCount: no snooze set leaves the badge alone", async () => {
  const { repo } = buildService(null, 7);
  const service = await makeService(repo);

  const result = await service.getUnreadCount(STUDENT_ID);

  assert.equal((result as { ok: true; value: number }).value, 7);
});

test("snoozing mutes only the count — the notification list is untouched", async () => {
  // This is the whole safety argument for the feature: muting must never look like deletion.
  const { repo } = buildService(new Date(Date.now() + 60 * 60 * 1000), 7);
  const service = await makeService(repo);

  const listed = await service.getAllPaged(STUDENT_ID, { page: 1, limit: 10 });

  assert.equal(listed.ok, true);
  assert.equal((listed as { ok: true; value: { total: number } }).value.total, 1);
});

test("getSnooze: a lapsed deadline reads as not snoozed", async () => {
  const { repo } = buildService(new Date(Date.now() - 1000));
  const service = await makeService(repo);

  const result = await service.getSnooze(STUDENT_ID);

  assert.equal((result as { ok: true; value: { snoozedUntil: Date | null } }).value.snoozedUntil, null);
});

test("setSnooze: null is forwarded to the repository as a clear", async () => {
  const { repo, calls } = buildService(null);
  const service = await makeService(repo);

  await service.setSnooze(STUDENT_ID, null);

  assert.deepEqual(calls.setSnoozedUntil, [null]);
});
