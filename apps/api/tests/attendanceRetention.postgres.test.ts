import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { AttendanceBaseRepository } from "../src/Infrastructure/repositories/attendance/AttendanceBaseRepository";
import { RetentionRepository } from "../src/Infrastructure/repositories/maintenance/RetentionRepository";
import { FacultyAnalyticsRepository } from "../src/Infrastructure/repositories/analytics/FacultyAnalyticsRepository";
import { ContentLibraryRepository } from "../src/Infrastructure/repositories/contentLibrary/ContentLibraryRepository";
import type { Db } from "../src/Infrastructure/db";

// Opt in against a disposable local PostgreSQL, never the application's DATABASE_URL.
const connectionString = process.env.TAPIZ_TEST_DATABASE_URL;

test("PostgreSQL: retention arrays, interrupted purge, taxonomy scope and reopened-session KPI", { skip: !connectionString }, async () => {
  assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(connectionString!).hostname), "integration database must be local");
  const client = new Client({ connectionString });
  await client.connect();
  const schema = `regression_${randomUUID().replaceAll("-", "")}`;
  try {
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET search_path TO "${schema}"`);
    await client.query(`
      CREATE TABLE assistants (id int PRIMARY KEY, "facultyId" int, "universityId" int, "isActive" boolean);
      CREATE TABLE students (id int PRIMARY KEY, "facultyId" int, "isActive" boolean, "firstName" text, "lastName" text);
      CREATE TABLE subjects (id int PRIMARY KEY, assistant_id int, name text, academic_year text, "absenceThreshold" int);
      CREATE TABLE sessions (id int PRIMARY KEY, subject_id int, "createdAt" timestamptz, "lastOpenedAt" timestamptz);
      CREATE TABLE attendances (id int PRIMARY KEY, session_id int, student_id int);
      CREATE TABLE student_subjects (student_id int, subject_id int);
      CREATE TABLE attendance_summaries (student_id int, subject_id int, academic_year text,
        attended_count int, total_sessions int, aggregated_at timestamptz, UNIQUE(student_id, subject_id));
      CREATE TABLE quizzes (id int, subject_id int, "opensAt" timestamptz, "closesAt" timestamptz, "isPractice" boolean, assistant_id int);
      CREATE TABLE posts (id int, subject_id int, "createdAt" timestamptz, "isPublished" boolean);
      CREATE TABLE faculty_content_taxonomies (id int, faculty_id int, archived_at timestamptz);
      INSERT INTO assistants VALUES (1, 1, 1, true);
      INSERT INTO students VALUES (1, 1, true, 'Ana', 'Test');
      INSERT INTO subjects VALUES (1, 1, 'History', '2022/2023', 5), (2, 1, 'Reopened', '2026/2027', 5);
      INSERT INTO student_subjects VALUES (1, 1), (1, 2);
      INSERT INTO sessions SELECT n, 1, NOW() - INTERVAL '3 years', NULL FROM generate_series(1,10) n;
      INSERT INTO attendances SELECT n, n, 1 FROM generate_series(1,10) n;
      INSERT INTO sessions VALUES (11, 2, NOW() - INTERVAL '90 days', NOW());
      INSERT INTO attendances VALUES (11,11,1);
      INSERT INTO faculty_content_taxonomies VALUES (1,1,NULL), (2,1,NOW()), (3,2,NULL);
    `);
    const db = drizzle(client) as unknown as Db;
    await client.query(`ALTER TABLE students ADD COLUMN "indexNumber" int DEFAULT 1, ADD COLUMN "enrollmentYear" int DEFAULT 2026, ADD COLUMN smer text DEFAULT 'PR';
      ALTER TABLE attendances ADD COLUMN "recordedAt" timestamptz DEFAULT NOW();
      INSERT INTO students (id, "facultyId", "isActive", "firstName", "lastName") VALUES (2,1,true,'Mila','Test');`);
    const attendance = new AttendanceBaseRepository(db);
    const roster = await attendance.findSessionRoster(11, [
      { studentId: 1, recordedAt: '2026-10-18T12:00:00.000Z' },
      { studentId: 2, recordedAt: '2026-10-18T12:01:00.000Z' },
      { studentId: 999, recordedAt: '2026-10-18T12:02:00.000Z' },
    ]);
    assert(roster.ok);
    assert.deepEqual(roster.value.map(row => row.student.id).sort(), [1,2], 'committed and pending are deduplicated, missing students ignored');
    assert.equal(roster.value.find(row => row.student.id === 2)!.recordedAt, '2026-10-18T12:01:00.000Z');
    const noPending = await attendance.findSessionRoster(11, []);
    assert(noPending.ok);
    assert.equal(noPending.value.length, 1);
    assert(!('email' in roster.value[0].student));
    const retention = new RetentionRepository(db);
    const analytics = new FacultyAnalyticsRepository(db);
    const taxonomy = new ContentLibraryRepository(() => db);
    const tenant = { facultyId: 1, universityId: 1 };
    for (const ids of [[], [1], [1, 2, 3]]) {
      const found = await taxonomy.taxonomyIdsInFaculty(tenant, ids);
      assert(found.ok);
      assert.deepEqual(found.value.map(r => r.id).sort(), ids.filter(id => id !== 3));
    }
    assert.equal(await retention.upsertAttendanceSummaries([]), 0);
    assert.equal(await retention.deleteAttendancesBatch([], 3), 0);
    assert.equal(await retention.upsertAttendanceSummaries(["2022/2023"]), 1);
    assert.equal(await retention.deleteAttendancesBatch(["2022/2023"], 3), 3);
    // Retrying after an interrupted purge must not replace the full 10/10 snapshot with 7/10.
    assert.equal(await retention.upsertAttendanceSummaries(["2022/2023", "2021/2022"]), 1);
    assert.equal((await client.query("SELECT attended_count FROM attendance_summaries")).rows[0].attended_count, 10);
    assert.equal(await retention.deleteAttendancesBatch(["2022/2023", "2021/2022"], 20), 7);
    assert.equal(await retention.deleteAttendancesBatch(["2022/2023"], 20), 0);
    const result = await analytics.getKpiSummary(1, new Date(Date.now() - 30 * 86400000));
    assert(result.ok);
    assert.deepEqual(result.value.atRiskStudents, [], "purged rows are retained attendance, not absences");
    const reopened = result.value.subjectActivity.find(s => s.subjectId === 2)!;
    assert.equal(reopened.sessionCount, 1);
    assert.equal(reopened.avgAttendanceRate, 100);
    assert.equal(result.value.subjectActivity.find(s => s.subjectId === 1)!.sessionCount, 0);
    // Nullable lastOpenedAt falls back to createdAt for older clients' newly created sessions.
    await client.query('UPDATE sessions SET "lastOpenedAt" = NULL, "createdAt" = NOW() WHERE id = 11');
    const fresh = await analytics.getKpiSummary(1, new Date(Date.now() - 30 * 86400000));
    assert(fresh.ok);
    assert.equal(fresh.value.subjectActivity.find(s => s.subjectId === 2)!.sessionCount, 1);
  } finally {
    await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await client.end();
  }
});
