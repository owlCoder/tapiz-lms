import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import Redis from "ioredis";
import { drizzle } from "drizzle-orm/node-postgres";
import { AttendanceBaseRepository } from "../src/Infrastructure/repositories/attendance/AttendanceBaseRepository";
import type { Db } from "../src/Infrastructure/db";
import { Ok } from "../src/shared/result";

const databaseUrl = process.env.TAPIZ_TEST_DATABASE_URL;
const valkeyUrl = process.env.TAPIZ_TEST_VALKEY_URL;

test("attendance: both QR flows, buffered roster, batch flush, co-assistant reads and concurrent manual writes", {
  skip: !databaseUrl || !valkeyUrl,
}, async () => {
  for (const url of [databaseUrl!, valkeyUrl!]) {
    assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname), "disposable local services only");
  }
  const namespace = `attendance_regression_${randomUUID().replaceAll("-", "")}`;
  process.env.JWT_SECRET = "attendance-integration-secret";
  process.env.CACHE_PREFIX = namespace;
  process.env.ATTENDANCE_FLUSH_THRESHOLD = "50";
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  const { configureAttendanceBuffer, flushForSession, pendingCountForSession } = await import("../src/Infrastructure/cache/attendanceBuffer");
  const { setSessionScanCache, deleteSessionScanCache } = await import("../src/Infrastructure/cache/scanCache");
  const { drainBackgroundTasks } = await import("../src/Infrastructure/background/backgroundTask");
  const { AttendanceScanService } = await import("../src/Application/services/attendance/AttendanceScanService");
  const { AttendanceBaseService } = await import("../src/Application/services/attendance/AttendanceCoreService");
  const { issueStudentQrToken } = await import("../src/Application/services/attendance/studentQrToken");
  const { readPendingRoster } = await import("../src/Infrastructure/cache/attendanceRoster");
  const client = new Client({ connectionString: databaseUrl });
  const valkey = new Redis(valkeyUrl!);
  const logger = { info() {}, warn() {}, error() {} };
  await client.connect();
  setValkeyClient(valkey);
  try {
    await client.query(`CREATE SCHEMA "${namespace}"; SET search_path TO "${namespace}";
      CREATE TABLE students (id int PRIMARY KEY, "firstName" text DEFAULT 'Student', "lastName" text DEFAULT 'Test',
        email text DEFAULT 'fixture@example.test', smer text DEFAULT 'PR', "indexNumber" int DEFAULT 1,
        "enrollmentYear" int DEFAULT 2026, grupa int, "isActive" boolean DEFAULT true);
      CREATE TABLE assistants (id int PRIMARY KEY, "firstName" text, "lastName" text);
      CREATE TABLE subjects (id int PRIMARY KEY, assistant_id int);
      CREATE TABLE sessions (id int PRIMARY KEY, subject_id int, assistant_id int, "sessionNumber" int,
        "sessionType" text, "qrToken" text, "qrExpiresAt" timestamptz, "isActive" boolean DEFAULT true,
        "createdAt" timestamptz DEFAULT NOW(), "lastOpenedAt" timestamptz);
      CREATE TABLE attendances (id serial PRIMARY KEY, student_id int REFERENCES students(id),
        session_id int REFERENCES sessions(id), "recordedAt" timestamptz DEFAULT NOW(), UNIQUE(student_id,session_id));
      INSERT INTO students (id) SELECT n FROM generate_series(1,131) n;
      INSERT INTO assistants VALUES (10,'Ana','Owner'), (11,'Boris','Colleague');
      INSERT INTO subjects VALUES (1,10);
      INSERT INTO sessions (id,subject_id,assistant_id,"sessionNumber","sessionType","qrToken","qrExpiresAt")
        VALUES (1,1,11,1,'Računarske vežbe','session-token',NOW()+INTERVAL '1 hour');`);
    const db = drizzle(client) as unknown as Db;
    configureAttendanceBuffer({ db, logger });
    const repo = new AttendanceBaseRepository(db);
    const expiresAt = new Date(Date.now() + 3600_000);
    const session = { id: 1, sessionNumber: 1, sessionType: "Računarske vežbe" as const, qrToken: "session-token",
      qrExpiresAt: expiresAt, subject: { id: 1 }, assistant: { id: 11 } };
    const enrollment = { isStudentEnrolled: async (id: number) => Ok(id <= 131) };
    const sessions = { findById: async (id: number) => Ok({ ...session, id }) };
    const students = { findByIdFull: async (id: number) => Ok({ id }) };
    const access = { hasAccess: async () => Ok(true) };
    const enrolled = { findSubjectStudents: async () => Ok(Array.from({ length: 131 }, (_, i) => ({ student: { id: i + 1 } }))) };
    const service = new AttendanceScanService(repo, enrollment, sessions as never, students as never, logger, access as never, enrolled as never);
    await setSessionScanCache(1, { token: session.qrToken, expiresAt: expiresAt.toISOString(), subjectId: 1,
      sessionNumber: 1, sessionType: session.sessionType, assistantId: 11 });

    const scan = (id: number) => id % 2 ? service.scan(id, { sessionId: 1, token: session.qrToken }) :
      service.scanStudent(10, { sessionId: 1, studentToken: issueStudentQrToken({ studentId: id, firstName: "Student", lastName: "Test" }).token });
    const first = await Promise.all(Array.from({ length: 20 }, (_, i) => scan(i + 1)));
    assert(first.every(result => result.ok));
    assert.equal(await pendingCountForSession(1), 20);
    assert.equal((await client.query("SELECT count(*)::int AS n FROM attendances")).rows[0].n, 0);
    const live = await repo.findSessionRoster(1, await readPendingRoster(1));
    assert(live.ok); assert.equal(live.value.length, 20, "accepted scans appear before the DB flush");
    const duplicate = await scan(1);
    assert(!duplicate.ok); assert.equal(duplicate.error.code, "ATTENDANCE_ALREADY_RECORDED");
    assert.equal((await service.scan(999, { sessionId: 1, token: session.qrToken })).ok, false);
    assert.equal((await service.scan(21, { sessionId: 1, token: "wrong" })).ok, false);

    const rest = await Promise.all(Array.from({ length: 40 }, (_, i) => scan(i + 21)));
    assert(rest.every(result => result.ok));
    await drainBackgroundTasks();
    await flushForSession(1);
    assert.equal((await client.query("SELECT count(*)::int AS n FROM attendances")).rows[0].n, 60);
    assert.equal(await pendingCountForSession(1), 0);
    const core = new AttendanceBaseService(repo, enrollment, sessions as never, students as never, logger, access as never, enrolled as never);
    const colleagueView = await core.getBySession(1, 11);
    assert(colleagueView.ok); assert.equal(colleagueView.value.length, 60, "a co-assistant sees every record, beyond 50");
    const ownerView = await core.getBySession(1, 10);
    assert(ownerView.ok); assert.equal(ownerView.value.length, 60);
    const writes = await Promise.all([repo.saveBulk([60, 61, 62], 1), repo.saveBulk([60, 61, 62], 1)]);
    assert(writes.every(result => result.ok));
    assert.equal(writes.reduce((n, result) => n + (result.ok ? result.value.added.length : 0), 0), 2);
    assert.equal((await client.query("SELECT count(*)::int AS n FROM attendances")).rows[0].n, 62);

    // Cache outage: two simultaneous fallback scans must produce one record and a
    // structured duplicate, never a unique-constraint 500 or a lost manual batch.
    const offline = async () => { throw new Error("fixture offline"); };
    setValkeyClient({ status: "ready", get: offline, exists: offline, mget: offline, setex: offline } as unknown as Redis);
    const fallback = await Promise.all([scan(63), scan(63)]);
    assert.equal(fallback.filter(result => result.ok).length, 1);
    for (const result of fallback) if (!result.ok) assert.equal(result.error.code, "ATTENDANCE_ALREADY_RECORDED");
    assert.equal((await client.query("SELECT count(*)::int AS n FROM attendances")).rows[0].n, 63);

    // All of these enter the cold-session retry path. It must schedule the same
    // threshold flush as the warm path, without waiting for an external cron.
    setValkeyClient(valkey);
    await client.query(`INSERT INTO sessions SELECT 2,subject_id,assistant_id,"sessionNumber","sessionType",
      "qrToken","qrExpiresAt","isActive","createdAt","lastOpenedAt" FROM sessions WHERE id=1`);
    for (let id = 1; id <= 55; id++) {
      await deleteSessionScanCache(2);
      assert((await service.scan(id, { sessionId: 2, token: session.qrToken })).ok);
    }
    await drainBackgroundTasks();
    assert((await client.query("SELECT count(*)::int AS n FROM attendances WHERE session_id=2")).rows[0].n >= 50,
      "a cold-session self-scan must flush at the threshold");
    await flushForSession(2);
    assert.equal((await client.query("SELECT count(*)::int AS n FROM attendances WHERE session_id=2")).rows[0].n, 55);
  } finally {
    await drainBackgroundTasks();
    setValkeyClient(null);
    const keys = await valkey.keys(`${namespace}:*`);
    if (keys.length) await valkey.del(...keys);
    await valkey.quit();
    await client.query(`DROP SCHEMA IF EXISTS "${namespace}" CASCADE`);
    await client.end();
  }
});
