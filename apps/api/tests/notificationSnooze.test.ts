import { test } from "node:test";
import assert from "node:assert/strict";
import "./testLifecycle";

process.env.JWT_SECRET = "test-secret";

/**
 * Notification snooze (#86). The badge count is muted while a snooze is active, but the
 * notifications themselves are untouched — nothing is deleted or marked read, so a student
 * loses no information by snoozing.
 */

let nextStudentId = 900_000;

function buildService(snoozedUntil: Date | null, unreadCount = 7) {
  const studentId = nextStudentId++;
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
  return { repo, calls, studentId };
}

async function makeService(repo: unknown) {
  const { NotificationBaseService } = await import("../src/Application/services/notification/NotificationBaseService");
  return new NotificationBaseService(repo as never, {} as never, {} as never, {} as never);
}

test("getUnreadCount: an active snooze mutes the badge to 0", async () => {
  const { repo, studentId } = buildService(new Date(Date.now() + 60 * 60 * 1000), 7);
  const service = await makeService(repo);

  const result = await service.getUnreadCount(studentId);

  assert.equal(result.ok, true);
  assert.equal((result as { ok: true; value: number }).value, 0);
});

test("getUnreadCount: a lapsed snooze no longer mutes the badge", async () => {
  const { repo, studentId } = buildService(new Date(Date.now() - 60 * 60 * 1000), 7);
  const service = await makeService(repo);

  const result = await service.getUnreadCount(studentId);

  assert.equal((result as { ok: true; value: number }).value, 7);
});

test("getUnreadCount: no snooze set leaves the badge alone", async () => {
  const { repo, studentId } = buildService(null, 7);
  const service = await makeService(repo);

  const result = await service.getUnreadCount(studentId);

  assert.equal((result as { ok: true; value: number }).value, 7);
});

test("snoozing mutes only the count — the notification list is untouched", async () => {
  // This is the whole safety argument for the feature: muting must never look like deletion.
  const { repo, studentId } = buildService(new Date(Date.now() + 60 * 60 * 1000), 7);
  const service = await makeService(repo);

  const listed = await service.getAllPaged(studentId, { page: 1, limit: 10 });

  assert.equal(listed.ok, true);
  assert.equal((listed as { ok: true; value: { total: number } }).value.total, 1);
});

test("getSnooze: a lapsed deadline reads as not snoozed", async () => {
  const { repo, studentId } = buildService(new Date(Date.now() - 1000));
  const service = await makeService(repo);

  const result = await service.getSnooze(studentId);

  assert.equal((result as { ok: true; value: { snoozedUntil: Date | null } }).value.snoozedUntil, null);
});

test("setSnooze: null is forwarded to the repository as a clear", async () => {
  const { repo, calls, studentId } = buildService(null);
  const service = await makeService(repo);

  await service.setSnooze(studentId, null);

  assert.deepEqual(calls.setSnoozedUntil, [null]);
});

test("preferences default missing legacy rows to enabled for every category and channel", async () => {
  const { repo, studentId } = buildService(null);
  Object.assign(repo, { getPreferences: async () => ({ ok: true, value: [] }) });
  const service = await makeService(repo);

  const result = await service.getPreferences(studentId, "student");

  assert.equal(result.ok, true);
  const preferences = (result as { ok: true; value: Array<{ enabled: boolean }> }).value;
  assert.equal(preferences.length, 10);
  assert.ok(preferences.every((preference) => preference.enabled));
});

test("structured target authorization rejects an entity outside the assistant's subject", async () => {
  const { NotificationBaseService } = await import("../src/Application/services/notification/NotificationBaseService");
  let createCalled = false;
  const service = new NotificationBaseService(
    {
      targetBelongsToSubject: async () => ({ ok: true, value: false }),
      createBroadcast: async () => { createCalled = true; return { ok: true, value: { id: 1 } }; },
    } as never,
    { findEnrolledStudents: async () => ({ ok: true, value: [] }) } as never,
    { hasAccess: async () => ({ ok: true, value: true }) } as never,
    {} as never,
  );

  const result = await service.send(7, {
    subjectId: 12,
    message: "Grade published",
    category: "GRADES",
    target: { type: "grade", id: 99 },
  });

  assert.equal(result.ok, false);
  assert.equal(createCalled, false);
});

test("legacy notification rows without a category map to GENERAL", async () => {
  const { rowToNotification } = await import("../src/Infrastructure/repositories/notification/NotificationBaseRepository");
  const notification = rowToNotification({
    id: 1,
    subject_id: 2,
    assistant_id: 3,
    type: "INFO",
    category: undefined,
    message: "Legacy message",
    target_student_id: null,
    target_type: null,
    target_id: null,
    createdAt: new Date(),
  } as never, false);
  assert.equal(notification.category, "GENERAL");
});

test("email opt-out blocks an assistant session-summary email before summary work starts", async () => {
  const { SessionSummaryEmailService } = await import("../src/Application/services/session/SessionSummaryEmailService");
  let enrollmentRead = false;
  let emailSent = false;
  const service = new SessionSummaryEmailService(
    { findSubjectStudents: async () => { enrollmentRead = true; return { ok: true, value: [] }; } } as never,
    { warn: () => undefined } as never,
    {} as never,
    { sendSessionSummary: async () => { emailSent = true; } } as never,
    { canReceiveEmail: async () => ({ ok: true, value: false }) } as never,
  );

  await service.sendSummaryEmail(4, { id: 9, subject: { id: 2, name: "Math" } } as never);

  assert.equal(enrollmentRead, false);
  assert.equal(emailSent, false);
});
