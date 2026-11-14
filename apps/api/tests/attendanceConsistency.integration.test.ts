import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import Redis from "ioredis";
import { eq, inArray } from "drizzle-orm";
import type { RowDataPacket } from "mysql2/promise";
import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import { assistants, attendances, sessions, students, subjects } from "../src/Infrastructure/db/schema";
import { Ok } from "../src/shared/result";
import type { ILogger } from "../src/Domain/ports/ILogger";

// The scan path is Valkey-first (Lua dedup, buffered roster, threshold flush), so this also needs a
// disposable local Valkey. Keys are namespaced per run through CACHE_PREFIX and removed afterwards.
const valkeyUrl = process.env.TAPIZ_TEST_VALKEY_URL;
const STUDENT_COUNT = 131;
const SESSION_TYPE = "Računarske vežbe" as const;

test("attendance: both QR flows, buffered roster, batch flush, co-assistant reads and concurrent manual writes", {
  skip: !mysqlIntegrationEnabled || !valkeyUrl,
  timeout: 120_000,
}, async () => {
  assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(valkeyUrl!).hostname), "disposable local Valkey only");
  const uuid = randomUUID();
  const namespace = `attendance_regression_${uuid.replaceAll("-", "")}`;
  const label = `mysql-attendance-${uuid}`;
  process.env.JWT_SECRET = "attendance-integration-secret";
  process.env.CACHE_PREFIX = namespace;
  const { db, pool, closeDb } = await mysqlTestContext();
  const { AttendanceBaseRepository } = await import("../src/Infrastructure/repositories/attendance/AttendanceBaseRepository");
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  const { configureAttendanceBuffer, flushForSession, pendingCountForSession } = await import("../src/Infrastructure/cache/attendanceBuffer");
  const { setSessionScanCache, deleteSessionScanCache } = await import("../src/Infrastructure/cache/scanCache");
  const { drainBackgroundTasks } = await import("../src/Infrastructure/background/backgroundTask");
  const { AttendanceScanService } = await import("../src/Application/services/attendance/AttendanceScanService");
  const { AttendanceBaseService } = await import("../src/Application/services/attendance/AttendanceCoreService");
  const { issueStudentQrToken } = await import("../src/Application/services/attendance/studentQrToken");
  const { readPendingRoster } = await import("../src/Infrastructure/cache/attendanceRoster");
  const valkey = new Redis(valkeyUrl!);
  const logger: ILogger = { info() {}, warn() {}, error() {}, debug() {} };
  const assistantIds: number[] = [];
  const studentIds: number[] = [];
  const sessionIds: number[] = [];
  let subjectId: number | undefined;
  setValkeyClient(valkey);

  const countAttendances = async (sessionId: number) => {
    const [[row]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS n FROM `attendances` WHERE `session_id` = ?", [sessionId]);
    return Number(row.n);
  };

  try {
    const [owner, colleague] = await db.insert(assistants).values([
      { email: `${label}-owner@example.invalid`, passwordHash: "synthetic-test-only", firstName: "Ana", lastName: "Owner" },
      { email: `${label}-colleague@example.invalid`, passwordHash: "synthetic-test-only", firstName: "Boris", lastName: "Colleague" },
    ]).$returningId();
    assistantIds.push(owner.id, colleague.id);
    const [subject] = await db.insert(subjects).values({
      name: `${label} subject`, code: `AC${uuid.replace(/-/g, "").slice(-12)}`, academicYear: "2096/2097", assistant_id: owner.id,
    }).$returningId();
    subjectId = subject.id;
    const indexBase = Number.parseInt(uuid.replace(/-/g, "").slice(-6), 16);
    const inserted = await db.insert(students).values(Array.from({ length: STUDENT_COUNT }, (_, i) => ({
      firstName: "Student", lastName: "Test", email: `${label}-${i + 1}@example.invalid`, passwordHash: "synthetic-test-only",
      indexNumber: indexBase + i, enrollmentYear: 2096, smer: "PR",
    }))).$returningId();
    studentIds.push(...inserted.map(row => row.id));
    assert.equal(studentIds.length, STUDENT_COUNT);
    // Fixture position n (1-based) -> real synthetic student id; the original fixture used ids 1..131.
    const sid = (n: number) => studentIds[n - 1];
    const enrolledIds = new Set(studentIds);
    const notEnrolledId = Math.max(...studentIds) + 1_000_000;

    const expiresAt = new Date(Date.now() + 3600_000);
    const qrToken = `${label}-session-token`;
    const [firstSession] = await db.insert(sessions).values({
      subject_id: subjectId, assistant_id: colleague.id, sessionNumber: 1, sessionType: SESSION_TYPE, qrToken, qrExpiresAt: expiresAt, heldOn: "2026-10-20",
    }).$returningId();
    sessionIds.push(firstSession.id);
    const s1 = firstSession.id;

    const ownSubjectId = subjectId;
    configureAttendanceBuffer({ db, logger });
    const repo = new AttendanceBaseRepository(db);
    const session = { id: s1, sessionNumber: 1, sessionType: SESSION_TYPE, qrToken,
      qrExpiresAt: expiresAt, subject: { id: ownSubjectId }, assistant: { id: colleague.id } };
    const enrollment = { isStudentEnrolled: async (id: number) => Ok(enrolledIds.has(id)) };
    const sessionFixtures = new Map([[s1, session]]);
    const sessionRepo = { findById: async (id: number) => Ok(sessionFixtures.get(id) ?? null) };
    const studentRepo = { findByIdFull: async (id: number) => Ok({ id }) };
    const access = { hasAccess: async () => Ok(true) };
    const enrolled = { findSubjectStudents: async () => Ok(studentIds.map(id => ({ student: { id } }))) };
    const service = new AttendanceScanService(repo, enrollment, sessionRepo as never, studentRepo as never, logger, access as never, enrolled as never);
    await setSessionScanCache(s1, { token: qrToken, expiresAt: expiresAt.toISOString(), subjectId: ownSubjectId,
      sessionNumber: 1, sessionType: SESSION_TYPE, assistantId: colleague.id });

    // Odd positions self-scan the session QR; even positions are scanned by the subject owner.
    const scan = (n: number, sessionId = s1) => n % 2
      ? service.scan(sid(n), { sessionId, token: qrToken })
      : service.scanStudent(owner.id, { sessionId, studentToken: issueStudentQrToken({ studentId: sid(n), firstName: "Student", lastName: "Test" }).token });
    const first = await Promise.all(Array.from({ length: 20 }, (_, i) => scan(i + 1)));
    assert(first.every(result => result.ok));
    assert.equal(await pendingCountForSession(s1), 20);
    assert.equal(await countAttendances(s1), 0);
    // Accepted scans never expire on their own: only a committed flush removes them.
    const { pendingKey, sessionPendingSetKey } = await import("../src/Infrastructure/cache/attendanceScan");
    assert.equal(await valkey.ttl(pendingKey(s1, sid(1))), -1);
    assert.equal(await valkey.ttl(sessionPendingSetKey(s1)), -1);
    const live = await repo.findSessionRoster(s1, await readPendingRoster(s1));
    assert(live.ok); assert.equal(live.value.length, 20, "accepted scans appear before the DB flush");
    const duplicate = await scan(1);
    assert(!duplicate.ok); assert.equal(duplicate.error.code, "ATTENDANCE_ALREADY_RECORDED");
    assert.equal((await service.scan(notEnrolledId, { sessionId: s1, token: qrToken })).ok, false);
    assert.equal((await service.scan(sid(21), { sessionId: s1, token: "wrong" })).ok, false);

    const rest = await Promise.all(Array.from({ length: 40 }, (_, i) => scan(i + 21)));
    assert(rest.every(result => result.ok));
    await drainBackgroundTasks();
    await flushForSession(s1);
    assert.equal(await countAttendances(s1), 60);
    assert.equal(await pendingCountForSession(s1), 0);
    const core = new AttendanceBaseService(repo, enrollment, sessionRepo as never, studentRepo as never, logger, access as never, enrolled as never);
    const colleagueView = await core.getBySession(s1, colleague.id);
    assert(colleagueView.ok); assert.equal(colleagueView.value.length, 60, "a co-assistant sees every record, beyond 50");
    const ownerView = await core.getBySession(s1, owner.id);
    assert(ownerView.ok); assert.equal(ownerView.value.length, 60);
    // Concurrent manual batches: the unique index arbitrates, each new row is added exactly once.
    const manual = [sid(60), sid(61), sid(62)];
    const writes = await Promise.all([repo.saveBulk(manual, s1), repo.saveBulk(manual, s1)]);
    assert(writes.every(result => result.ok));
    assert.equal(writes.reduce((n, result) => n + (result.ok ? result.value.added.length : 0), 0), 2);
    assert.equal(await countAttendances(s1), 62);

    // Cache outage: two simultaneous fallback scans must produce one record and a
    // structured duplicate, never a unique-constraint 500 or a lost manual batch.
    const offline = async () => { throw new Error("fixture offline"); };
    setValkeyClient({ status: "ready", get: offline, exists: offline, mget: offline, setex: offline } as unknown as Redis);
    const fallback = await Promise.all([scan(63), scan(63)]);
    assert.equal(fallback.filter(result => result.ok).length, 1);
    for (const result of fallback) if (!result.ok) assert.equal(result.error.code, "ATTENDANCE_ALREADY_RECORDED");
    assert.equal(await countAttendances(s1), 63);

    // All of these enter the cold-session retry path. It must schedule the same
    // threshold flush as the warm path, without waiting for an external cron.
    setValkeyClient(valkey);
    const secondQrToken = `${label}-session-token-2`;
    const [secondSession] = await db.insert(sessions).values({
      subject_id: ownSubjectId, assistant_id: colleague.id, sessionNumber: 2, sessionType: SESSION_TYPE,
      qrToken: secondQrToken, qrExpiresAt: expiresAt, heldOn: "2026-10-20",
    }).$returningId();
    sessionIds.push(secondSession.id);
    const s2 = secondSession.id;
    sessionFixtures.set(s2, { ...session, id: s2, sessionNumber: 2, qrToken: secondQrToken });
    for (let n = 1; n <= 55; n++) {
      await deleteSessionScanCache(s2);
      assert((await service.scan(sid(n), { sessionId: s2, token: secondQrToken })).ok);
    }
    await drainBackgroundTasks();
    assert(await countAttendances(s2) >= 50, "a cold-session self-scan must flush at the threshold");
    await flushForSession(s2);
    assert.equal(await countAttendances(s2), 55);
  } finally {
    await drainBackgroundTasks();
    setValkeyClient(null);
    const keys = await valkey.keys(`${namespace}:*`);
    if (keys.length) await valkey.del(...keys);
    await valkey.quit();
    // The repositories use the application pool, so fixtures are committed and removed child-first.
    if (sessionIds.length) {
      await db.delete(attendances).where(inArray(attendances.session_id, sessionIds));
      await db.delete(sessions).where(inArray(sessions.id, sessionIds));
    }
    if (subjectId !== undefined) await db.delete(subjects).where(eq(subjects.id, subjectId));
    if (studentIds.length) {
      await db.delete(attendances).where(inArray(attendances.student_id, studentIds));
      await db.delete(students).where(inArray(students.id, studentIds));
    }
    if (assistantIds.length) await db.delete(assistants).where(inArray(assistants.id, assistantIds));
    await closeDb();
  }
});
