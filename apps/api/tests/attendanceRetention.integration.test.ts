import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import type { RowDataPacket } from "mysql2/promise";
import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import {
  assistants,
  attendanceSummaries,
  attendances,
  faculties,
  facultyContentTaxonomies,
  sessions,
  studentSubjects,
  students,
  subjects,
  universities,
} from "../src/Infrastructure/db/schema";

// Academic years no real or other synthetic fixture uses: the retention queries are scoped by
// academic year across the whole database, so the counts below must only ever see this test's rows.
const PURGED_YEAR = "1901/1902";
const EMPTY_YEAR = "1900/1901";
const CURRENT_YEAR = "2096/2097";
const DAY_MS = 86_400_000;

test("MySQL: retention IN-lists, interrupted purge, taxonomy scope and reopened-session KPI", { skip: !mysqlIntegrationEnabled, timeout: 30_000 }, async () => {
  const { db, pool, closeDb } = await mysqlTestContext();
  const { AttendanceBaseRepository } = await import("../src/Infrastructure/repositories/attendance/AttendanceBaseRepository");
  const { RetentionRepository } = await import("../src/Infrastructure/repositories/maintenance/RetentionRepository");
  const { FacultyAnalyticsRepository } = await import("../src/Infrastructure/repositories/analytics/FacultyAnalyticsRepository");
  const { ContentLibraryRepository } = await import("../src/Infrastructure/repositories/contentLibrary/ContentLibraryRepository");
  const uuid = randomUUID();
  const label = `mysql-retention-${uuid}`;
  const codeSuffix = uuid.replace(/-/g, "").slice(-12);
  const universityIds: number[] = [];
  const facultyIds: number[] = [];
  const subjectIds: number[] = [];
  const studentIds: number[] = [];
  const taxonomyIds: number[] = [];
  let assistantId: number | undefined;

  const countRows = async (statement: string, values: unknown[]) => {
    const [[row]] = await pool.query<RowDataPacket[]>(statement, values);
    return Number(row.n);
  };

  try {
    const [university] = await db.insert(universities).values({ name: `${label} university`, shortName: `${label} u` }).$returningId();
    universityIds.push(university.id);
    const [faculty, otherFaculty] = await db.insert(faculties).values([
      { universityId: university.id, name: `${label} faculty`, shortName: `${label} f1` },
      { universityId: university.id, name: `${label} other faculty`, shortName: `${label} f2` },
    ]).$returningId();
    facultyIds.push(faculty.id, otherFaculty.id);
    const facultyId = faculty.id;

    const [assistant] = await db.insert(assistants).values({
      email: `${label}@example.invalid`, passwordHash: "synthetic-test-only", firstName: "Synthetic",
      universityId: university.id, facultyId, isActive: true,
    }).$returningId();
    assistantId = assistant.id;

    const indexBase = Number.parseInt(uuid.replace(/-/g, "").slice(-6), 16);
    const [ana, mila] = await db.insert(students).values([
      { firstName: "Ana", lastName: "Test", email: `${label}-ana@example.invalid`, passwordHash: "synthetic-test-only",
        indexNumber: indexBase, enrollmentYear: 2096, facultyId, universityId: university.id, isActive: true },
      { firstName: "Mila", lastName: "Test", email: `${label}-mila@example.invalid`, passwordHash: "synthetic-test-only",
        indexNumber: indexBase + 1, enrollmentYear: 2096, facultyId, universityId: university.id, isActive: true },
    ]).$returningId();
    studentIds.push(ana.id, mila.id);

    const [history, reopened] = await db.insert(subjects).values([
      { name: "History", code: `RH${codeSuffix}`, academicYear: PURGED_YEAR, assistant_id: assistantId, absenceThreshold: 5 },
      { name: "Reopened", code: `RR${codeSuffix}`, academicYear: CURRENT_YEAR, assistant_id: assistantId, absenceThreshold: 5 },
    ]).$returningId();
    subjectIds.push(history.id, reopened.id);
    await db.insert(studentSubjects).values([
      { student_id: ana.id, subject_id: history.id },
      { student_id: ana.id, subject_id: reopened.id },
    ]);

    const now = Date.now();
    const threeYearsAgo = new Date(now - 3 * 365 * DAY_MS);
    const historySessions = await db.insert(sessions).values(Array.from({ length: 10 }, (_, i) => ({
      subject_id: history.id, assistant_id: assistantId!, sessionNumber: i + 1, qrToken: `${label}-history-${i + 1}`,
      qrExpiresAt: threeYearsAgo, createdAt: threeYearsAgo, lastOpenedAt: null, heldOn: "2023-10-20",
    }))).$returningId();
    await db.insert(attendances).values(historySessions.map(({ id }) => ({ student_id: ana.id, session_id: id })));
    const [reopenedSession] = await db.insert(sessions).values({
      subject_id: reopened.id, assistant_id: assistantId, sessionNumber: 1, qrToken: `${label}-reopened`,
      qrExpiresAt: new Date(now + DAY_MS), createdAt: new Date(now - 90 * DAY_MS), lastOpenedAt: new Date(now), heldOn: "2026-10-20",
    }).$returningId();
    await db.insert(attendances).values({ student_id: ana.id, session_id: reopenedSession.id });

    const [activeTag, archivedTag, foreignTag] = await db.insert(facultyContentTaxonomies).values([
      { facultyId, kind: "tag", name: `${label} active`, createdBy: assistantId, updatedBy: assistantId },
      { facultyId, kind: "tag", name: `${label} archived`, archivedAt: new Date(now), createdBy: assistantId, updatedBy: assistantId },
      { facultyId: otherFaculty.id, kind: "tag", name: `${label} foreign`, createdBy: assistantId, updatedBy: assistantId },
    ]).$returningId();
    taxonomyIds.push(activeTag.id, archivedTag.id, foreignTag.id);

    // Live roster: committed rows and pending (not yet flushed) scans are merged and deduplicated,
    // and pending ids without a student row are ignored.
    const [[maxStudent]] = await pool.query<RowDataPacket[]>("SELECT COALESCE(MAX(id), 0) AS id FROM `students`");
    const missingStudentId = Number(maxStudent.id) + 1_000_000;
    const attendance = new AttendanceBaseRepository(db);
    const roster = await attendance.findSessionRoster(reopenedSession.id, [
      { studentId: ana.id, recordedAt: "2026-10-18T12:00:00.000Z" },
      { studentId: mila.id, recordedAt: "2026-10-18T12:01:00.000Z" },
      { studentId: missingStudentId, recordedAt: "2026-10-18T12:02:00.000Z" },
    ]);
    assert(roster.ok);
    assert.deepEqual(roster.value.map(row => row.student.id).sort((a, b) => a - b), [ana.id, mila.id], "committed and pending are deduplicated, missing students ignored");
    assert.equal(roster.value.find(row => row.student.id === mila.id)!.recordedAt, "2026-10-18T12:01:00.000Z");
    const noPending = await attendance.findSessionRoster(reopenedSession.id, []);
    assert(noPending.ok);
    assert.equal(noPending.value.length, 1);
    assert(!("email" in roster.value[0].student));

    // Taxonomy scope: an empty id list never reaches SQL, archived tags stay in scope, another
    // faculty's tag never does.
    const taxonomy = new ContentLibraryRepository(() => db);
    const tenant = { facultyId, universityId: university.id };
    for (const ids of [[], [activeTag.id], [activeTag.id, archivedTag.id, foreignTag.id]]) {
      const found = await taxonomy.taxonomyIdsInFaculty(tenant, ids);
      assert(found.ok);
      assert.deepEqual(found.value.map(r => r.id).sort((a, b) => a - b), ids.filter(id => id !== foreignTag.id).sort((a, b) => a - b));
    }

    // Retention: empty year lists short-circuit (MySQL `IN ()` is a syntax error, so the repository
    // must never build it), and multi-year lists bind as an IN list of parameters.
    const retention = new RetentionRepository(db);
    assert.equal(await retention.upsertAttendanceSummaries([]), 0);
    assert.equal(await retention.deleteAttendancesBatch([], 3), 0);
    assert.equal(await retention.upsertAttendanceSummaries([PURGED_YEAR]), 1);
    assert.equal(await retention.deleteAttendancesBatch([PURGED_YEAR], 3), 3);
    // Retrying after an interrupted purge must not replace the full 10/10 snapshot with 7/10, and
    // must report the upserted source rows (1), not MySQL's ON DUPLICATE KEY affectedRows (2).
    assert.equal(await retention.upsertAttendanceSummaries([PURGED_YEAR, EMPTY_YEAR]), 1);
    const summaries = await db.select().from(attendanceSummaries)
      .where(and(eq(attendanceSummaries.student_id, ana.id), inArray(attendanceSummaries.subject_id, subjectIds)));
    assert.equal(summaries.length, 1);
    assert.equal(summaries[0].subject_id, history.id);
    assert.equal(summaries[0].academicYear, PURGED_YEAR);
    assert.equal(summaries[0].attendedCount, 10);
    assert.equal(summaries[0].totalSessions, 10);
    assert.equal(await retention.deleteAttendancesBatch([PURGED_YEAR, EMPTY_YEAR], 20), 7);
    assert.equal(await retention.deleteAttendancesBatch([PURGED_YEAR], 20), 0);
    assert.equal(await countRows("SELECT COUNT(*) AS n FROM `attendances` WHERE `student_id` = ?", [ana.id]), 1, "only the current-year attendance survives");

    const analytics = new FacultyAnalyticsRepository(db);
    const result = await analytics.getKpiSummary(facultyId, new Date(Date.now() - 30 * DAY_MS));
    assert(result.ok);
    assert.deepEqual(result.value.atRiskStudents, [], "purged rows are retained attendance, not absences");
    const reopenedActivity = result.value.subjectActivity.find(s => s.subjectId === reopened.id)!;
    assert.equal(reopenedActivity.sessionCount, 1);
    assert.equal(reopenedActivity.avgAttendanceRate, 100);
    assert.equal(result.value.subjectActivity.find(s => s.subjectId === history.id)!.sessionCount, 0);
    // Nullable lastOpenedAt falls back to createdAt for older clients' newly created sessions.
    await db.update(sessions).set({ lastOpenedAt: null, createdAt: new Date() }).where(eq(sessions.id, reopenedSession.id));
    const fresh = await analytics.getKpiSummary(facultyId, new Date(Date.now() - 30 * DAY_MS));
    assert(fresh.ok);
    assert.equal(fresh.value.subjectActivity.find(s => s.subjectId === reopened.id)!.sessionCount, 1);
  } finally {
    // Repositories use the application pool, so fixtures are committed and removed child-first.
    if (taxonomyIds.length) await db.delete(facultyContentTaxonomies).where(inArray(facultyContentTaxonomies.id, taxonomyIds));
    if (subjectIds.length) {
      await db.delete(attendanceSummaries).where(inArray(attendanceSummaries.subject_id, subjectIds));
      const sessionRows = await db.select({ id: sessions.id }).from(sessions).where(inArray(sessions.subject_id, subjectIds));
      if (sessionRows.length) {
        await db.delete(attendances).where(inArray(attendances.session_id, sessionRows.map(row => row.id)));
        await db.delete(sessions).where(inArray(sessions.id, sessionRows.map(row => row.id)));
      }
      await db.delete(studentSubjects).where(inArray(studentSubjects.subject_id, subjectIds));
      await db.delete(subjects).where(inArray(subjects.id, subjectIds));
    }
    if (studentIds.length) await db.delete(students).where(inArray(students.id, studentIds));
    if (assistantId !== undefined) await db.delete(assistants).where(eq(assistants.id, assistantId));
    if (facultyIds.length) await db.delete(faculties).where(inArray(faculties.id, facultyIds));
    if (universityIds.length) await db.delete(universities).where(inArray(universities.id, universityIds));
    await closeDb();
  }
});
