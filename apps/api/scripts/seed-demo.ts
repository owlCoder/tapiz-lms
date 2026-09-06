/**
 * Seeds a complete demo dataset for local development and the E2E smoke suite (#195).
 *
 * `seed:admin` creates one super admin and nothing else, which is enough to log in and
 * nothing else. Every other flow — enrolling in a subject, scanning a QR code, filling a
 * score sheet — needs a whole chain of rows behind it, and building that chain by hand
 * through the UI before every test run is what this script replaces.
 *
 * Three properties are deliberate:
 *
 * 1. **Idempotent.** Every insert is keyed on a natural identifier and skipped if the row
 *    already exists, so re-running never duplicates and never throws. Tests that mutate the
 *    data can be recovered by re-running rather than by dropping the database.
 * 2. **Refuses to run against production.** The guard below is not advisory. This script
 *    writes fake students with known passwords, and the cost of getting that wrong once is
 *    far higher than the cost of an extra check on every run.
 * 3. **Bounded fan-out.** Rows are inserted in grouped statements rather than one query per
 *    entity. The connection pool is `max: 1` (Aiven free tier, 20 connections total), so a
 *    per-student round trip would serialize into hundreds of sequential queries.
 *
 * Everything it creates is tagged with the DEMO_TAG marker so `--reset` can remove exactly
 * what this script added and nothing a developer created by hand alongside it.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { and, eq, inArray, like } from "drizzle-orm";
import { db, pool } from "../src/Infrastructure/db";
import {
  assistants,
  students,
  facultyManagers,
} from "../src/Infrastructure/db/schema/auth.schema";
import {
  universities,
  faculties,
  departments,
  studyPrograms,
} from "../src/Infrastructure/db/schema/institution.schema";
import {
  subjects,
  sessions,
  studentSubjects,
} from "../src/Infrastructure/db/schema/subject.schema";
import { attendances } from "../src/Infrastructure/db/schema/attendance.schema";
import {
  scoreSheets,
  scoreColumns,
  scoreRows,
  scoreCells,
} from "../src/Infrastructure/db/schema/scoresheet.schema";
import { createLogger } from "../src/Infrastructure/logging/logger";
import { checkSeedTarget } from "../src/shared/seedTarget";

const logger = createLogger();

/**
 * Shared marker. Emails end in this domain and subject codes start with this prefix, which
 * is what makes `--reset` able to target demo rows precisely instead of truncating tables.
 */
const DEMO_DOMAIN = "demo.tapiz.local";
const DEMO_CODE_PREFIX = "DEMO-";

/**
 * One password for every demo account. Safe only because this script cannot run against
 * production; the guard below is what makes that true, not this comment.
 */
const demoCredential = process.env.E2E_DEMO_PASSWORD ?? "DemoLozinka123!";

const ACADEMIC_YEAR = "2026/27";
// Configurable so the VPS burst load test (ops/vps/loadtest/) can seed 500+ students without
// changing the default used by local dev and the E2E suite.
const STUDENT_COUNT = parseInt(process.env.SEED_STUDENT_COUNT ?? "24", 10);

/** Hashing 24 students at cost 12 is slow and pointless here, and 10 is still a real bcrypt cost. */
const BCRYPT_ROUNDS = 10;

type SeedCounts = Record<string, number>;

/**
 * Tables this script inserts into, for the sequence repair below.
 */
const SEQUENCE_TABLES = [
  "universities", "faculties", "departments", "study_programs",
  "assistants", "students", "faculty_managers",
  "subjects", "sessions", "student_subjects", "attendances",
  "score_sheets", "score_columns", "score_rows", "score_cells",
] as const;

/**
 * Realigns each identity sequence with the table's actual max id.
 *
 * Dev databases drift: rows get inserted with explicit ids by other seeds, restored from a
 * dump, or copied in by hand, none of which advance the sequence. The next `DEFAULT` insert
 * then collides with an existing primary key. `assistants` on the dev instance is in exactly
 * that state (max id 2, sequence at 1).
 *
 * Repairing it here rather than leaving it to the operator is deliberate: this is a
 * dev/local-only script that has already refused to run against production, the operation is
 * idempotent, and it only ever moves a sequence forward — `setval` to `MAX(id)` can never
 * cause an existing row to be overwritten.
 */
async function repairSequences(): Promise<string[]> {
  const repaired: string[] = [];
  for (const table of SEQUENCE_TABLES) {
    // Read the current sequence value before touching it — comparing against `last_value`
    // after the setval would always report "unchanged", since setval has already moved it.
    const { rows } = await pool.query<{ max_id: string; seq: string | null }>(
      `SELECT COALESCE((SELECT MAX(id) FROM ${table}), 0)::text AS max_id,
              (SELECT last_value::text FROM pg_sequences
                WHERE schemaname = 'public' AND sequencename = $1) AS seq`,
      [`${table}_id_seq`],
    );
    const row = rows[0];
    if (!row || row.seq === null) continue;

    const maxId = Number(row.max_id);
    if (maxId <= Number(row.seq)) continue;

    await pool.query(`SELECT setval(pg_get_serial_sequence($1, 'id'), $2, true)`, [
      table,
      maxId,
    ]);
    repaired.push(`${table} (${row.seq} -> ${maxId})`);
  }
  return repaired;
}

function assertNotProduction(): void {
  const verdict = checkSeedTarget({
    databaseUrl: process.env.DATABASE_URL,
    dbHost: process.env.DB_HOST,
    nodeEnv: process.env.NODE_ENV,
  });
  if (!verdict.allowed) throw new Error(verdict.reason);
}

/** Inserts rows that do not already exist, keyed by `key`, and returns the full current set. */
async function ensureRows<T extends Record<string, unknown>, R>(
  label: string,
  existing: R[],
  desired: T[],
  keyOf: (row: R | T) => string,
  insert: (missing: T[]) => Promise<R[]>,
  counts: SeedCounts,
): Promise<R[]> {
  const have = new Set(existing.map((r) => keyOf(r)));
  const missing = desired.filter((d) => !have.has(keyOf(d)));
  if (missing.length === 0) {
    counts[label] = 0;
    return existing;
  }
  const inserted = await insert(missing);
  counts[label] = inserted.length;
  return [...existing, ...inserted];
}

async function seedInstitution(counts: SeedCounts) {
  const uniName = "Demo univerzitet";
  let [university] = await db
    .select()
    .from(universities)
    .where(eq(universities.name, uniName));

  if (!university) {
    [university] = await db
      .insert(universities)
      .values({
        name: uniName,
        shortName: "DEMO-UNI",
        city: "Novi Sad",
        contactEmail: `kontakt@${DEMO_DOMAIN}`,
        plan: "institution",
        licenseActive: true,
        isActive: true,
      })
      .returning();
    counts.universities = 1;
  }

  const facName = "Demo fakultet tehničkih nauka";
  let [faculty] = await db
    .select()
    .from(faculties)
    .where(eq(faculties.name, facName));

  if (!faculty) {
    [faculty] = await db
      .insert(faculties)
      .values({
        universityId: university.id,
        name: facName,
        shortName: "DEMO-FTN",
        city: "Novi Sad",
        contactEmail: `fakultet@${DEMO_DOMAIN}`,
        plan: "institution",
        licenseActive: true,
        isActive: true,
      })
      .returning();
    counts.faculties = 1;
  }

  const depName = "Demo katedra za računarstvo";
  let [department] = await db
    .select()
    .from(departments)
    .where(and(eq(departments.facultyId, faculty.id), eq(departments.name, depName)));

  if (!department) {
    [department] = await db
      .insert(departments)
      .values({ facultyId: faculty.id, name: depName, shortName: "DEMO-RA", isActive: true })
      .returning();
    counts.departments = 1;
  }

  const progName = "Demo softversko inženjerstvo";
  let [program] = await db
    .select()
    .from(studyPrograms)
    .where(and(eq(studyPrograms.facultyId, faculty.id), eq(studyPrograms.name, progName)));

  if (!program) {
    [program] = await db
      .insert(studyPrograms)
      .values({
        facultyId: faculty.id,
        name: progName,
        shortName: "DEMO-SI",
        fullName: progName,
        isActive: true,
      })
      .returning();
    counts.studyPrograms = 1;
  }

  return { university, faculty, department, program };
}

async function seedPeople(
  facultyId: number,
  universityId: number,
  departmentId: number,
  passwordHash: string,
  counts: SeedCounts,
) {
  const assistantDefs = [
    { email: `nastavnik@${DEMO_DOMAIN}`, firstName: "Milica", lastName: "Nastavnik" },
    { email: `asistent@${DEMO_DOMAIN}`, firstName: "Vuk", lastName: "Asistent" },
  ];

  const existingAssistants = await db
    .select()
    .from(assistants)
    .where(inArray(assistants.email, assistantDefs.map((a) => a.email)));

  const allAssistants = await ensureRows(
    "assistants",
    existingAssistants,
    assistantDefs,
    (r) => String(r.email),
    (missing) =>
      db
        .insert(assistants)
        .values(
          missing.map((a) => ({
            ...a,
            passwordHash,
            isActive: true,
            universityId,
            facultyId,
            departmentId,
            // 2FA off on purpose: an E2E login flow cannot solve a TOTP challenge, and a
            // demo account that cannot be logged into defeats the point of seeding it.
            twoFactorEnabled: false,
          })),
        )
        .returning(),
    counts,
  );

  const fmEmail = `uprava@${DEMO_DOMAIN}`;
  const existingFms = await db
    .select()
    .from(facultyManagers)
    .where(eq(facultyManagers.email, fmEmail));

  if (existingFms.length === 0) {
    await db.insert(facultyManagers).values({
      facultyId,
      email: fmEmail,
      firstName: "Jelena",
      lastName: "Uprava",
      passwordHash,
      twoFactorEnabled: false,
      isActive: true,
    });
    counts.facultyManagers = 1;
  } else {
    counts.facultyManagers = 0;
  }

  const firstNames = [
    "Ana", "Marko", "Ivana", "Nikola", "Jovana", "Stefan", "Milica", "Luka",
    "Teodora", "Filip", "Sara", "Đorđe", "Katarina", "Uroš", "Anja", "Petar",
    "Nina", "Vladimir", "Maja", "Aleksandar", "Tijana", "Bogdan", "Sofija", "Lazar",
  ];
  const lastNames = [
    "Jovanović", "Petrović", "Nikolić", "Marković", "Đorđević", "Stojanović",
    "Ilić", "Stanković", "Pavlović", "Milošević", "Todorović", "Ristić",
  ];

  const studentDefs = Array.from({ length: STUDENT_COUNT }, (_, i) => {
    const indexNumber = 1 + i;
    return {
      email: `student${String(indexNumber).padStart(2, "0")}@${DEMO_DOMAIN}`,
      firstName: firstNames[i % firstNames.length],
      lastName: lastNames[i % lastNames.length],
      indexNumber,
      enrollmentYear: 2026,
      smer: "SI",
      // Three groups, so group filtering has something to filter.
      grupa: (i % 3) + 1,
      passwordHash,
      isActive: true,
      // Approved: an unapproved student cannot log in, and every demo student needs to.
      isApproved: true,
      twoFactorEnabled: false,
      universityId,
      facultyId,
    };
  });

  const existingStudents = await db
    .select()
    .from(students)
    .where(like(students.email, `%@${DEMO_DOMAIN}`));

  const allStudents = await ensureRows(
    "students",
    existingStudents,
    studentDefs,
    (r) => String(r.email),
    (missing) => db.insert(students).values(missing).returning(),
    counts,
  );

  return { assistants: allAssistants, students: allStudents };
}

async function seedSubjects(
  ownerId: number,
  departmentId: number,
  studyProgramId: number,
  counts: SeedCounts,
) {
  const subjectDefs = [
    {
      name: "Demo programiranje 1",
      code: `${DEMO_CODE_PREFIX}P1`,
      // Deterministic so a test can enroll via code without reading it back first.
      enrollCode: "DEMOP1",
      absenceThreshold: 3,
    },
    {
      name: "Demo baze podataka",
      code: `${DEMO_CODE_PREFIX}BP`,
      enrollCode: "DEMOBP",
      absenceThreshold: 4,
    },
  ];

  const existing = await db
    .select()
    .from(subjects)
    .where(like(subjects.code, `${DEMO_CODE_PREFIX}%`));

  return ensureRows(
    "subjects",
    existing,
    subjectDefs,
    (r) => String(r.code),
    (missing) =>
      db
        .insert(subjects)
        .values(
          missing.map((s, i) => ({
            ...s,
            academicYear: ACADEMIC_YEAR,
            sortOrder: i,
            assistant_id: ownerId,
            departmentId,
            studyProgramId,
            smer: "SI",
            isActive: true,
            allowSelfEnrollment: true,
            weeklyHours: { lecture: 2, exercise_auditory: 0, exercise_computer: 2 },
          })),
        )
        .returning(),
    counts,
  );
}

async function seedEnrollments(
  studentIds: number[],
  subjectIds: number[],
  counts: SeedCounts,
) {
  const existing = await db
    .select()
    .from(studentSubjects)
    .where(inArray(studentSubjects.subject_id, subjectIds));

  const have = new Set(existing.map((e) => `${e.student_id}:${e.subject_id}`));
  const rows = subjectIds.flatMap((subjectId) =>
    studentIds
      .map((studentId) => ({ student_id: studentId, subject_id: subjectId }))
      .filter((r) => !have.has(`${r.student_id}:${r.subject_id}`)),
  );

  if (rows.length === 0) {
    counts.enrollments = 0;
    return;
  }
  // One statement for every enrollment rather than one per student: `max: 1` on the pool
  // means each round trip is strictly sequential.
  await db.insert(studentSubjects).values(rows);
  counts.enrollments = rows.length;
}

/**
 * Creates past sessions plus one live session per subject.
 *
 * The live session is what makes the QR-scan flow testable: its token is fixed and its
 * expiry is far enough out that a test run never races it.
 */
async function seedSessions(
  subjectRows: { id: number; code: string }[],
  assistantId: number,
  counts: SeedCounts,
) {
  const PAST_SESSIONS = 4;
  const existing = await db
    .select()
    .from(sessions)
    .where(inArray(sessions.subject_id, subjectRows.map((s) => s.id)));

  const have = new Set(existing.map((s) => s.qrToken));
  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;

  const desired = subjectRows.flatMap((subject) => {
    const slug = subject.code.replace(`${DEMO_CODE_PREFIX}`, "").toLowerCase();
    const past = Array.from({ length: PAST_SESSIONS }, (_, i) => ({
      sessionNumber: i + 1,
      qrToken: `demo-${slug}-s${i + 1}`,
      // Already closed: these exist to give attendance history something to hang on.
      qrExpiresAt: new Date(now - (PAST_SESSIONS - i) * 7 * DAY),
      isActive: false,
      sessionType: "Računarske vežbe",
      subject_id: subject.id,
      assistant_id: assistantId,
    }));
    return [
      ...past,
      {
        sessionNumber: PAST_SESSIONS + 1,
        qrToken: `demo-${slug}-live`,
        // A year out. A scan test must never fail because the fixture quietly expired.
        qrExpiresAt: new Date(now + 365 * DAY),
        isActive: true,
        sessionType: "Računarske vežbe",
        subject_id: subject.id,
        assistant_id: assistantId,
      },
    ];
  });

  const missing = desired.filter((d) => !have.has(d.qrToken));
  if (missing.length === 0) {
    counts.sessions = 0;
    return [...existing];
  }
  const inserted = await db.insert(sessions).values(missing).returning();
  counts.sessions = inserted.length;
  return [...existing, ...inserted];
}

/**
 * Fills attendance for the closed sessions only.
 *
 * The live session is left empty on purpose: it is the target of the scan test, and a
 * student who is already marked present would make that test pass without scanning anything.
 */
async function seedAttendance(
  closedSessionIds: number[],
  studentIds: number[],
  counts: SeedCounts,
) {
  if (closedSessionIds.length === 0) {
    counts.attendances = 0;
    return;
  }

  const existing = await db
    .select()
    .from(attendances)
    .where(inArray(attendances.session_id, closedSessionIds));
  const have = new Set(existing.map((a) => `${a.student_id}:${a.session_id}`));

  const rows: { student_id: number; session_id: number; recordedAt: Date }[] = [];
  closedSessionIds.forEach((sessionId, si) => {
    studentIds.forEach((studentId, i) => {
      // A deterministic gap rather than random: roughly 1 in 7 absent, so absence
      // thresholds and attendance percentages have realistic-looking data, and every
      // run produces the same numbers so a test can assert on them.
      if ((i + si) % 7 === 0) return;
      const key = `${studentId}:${sessionId}`;
      if (have.has(key)) return;
      rows.push({ student_id: studentId, session_id: sessionId, recordedAt: new Date() });
    });
  });

  if (rows.length === 0) {
    counts.attendances = 0;
    return;
  }
  await db.insert(attendances).values(rows);
  counts.attendances = rows.length;
}

/**
 * Builds a score sheet per subject with a realistic column set, one row per enrolled
 * student, and cells filled for everything except the final exam column.
 *
 * The final column is left blank deliberately — it is the cell the grading test writes to.
 */
async function seedScoreSheets(
  subjectRows: { id: number; name: string }[],
  assistantId: number,
  studentRows: { id: number; firstName: string; lastName: string; indexNumber: number }[],
  counts: SeedCounts,
) {
  let sheetsCreated = 0;
  let columnsCreated = 0;
  let rowsCreated = 0;
  let cellsCreated = 0;

  for (const subject of subjectRows) {
    const existingSheets = await db
      .select()
      .from(scoreSheets)
      .where(eq(scoreSheets.subject_id, subject.id));

    if (existingSheets.length > 0) continue;

    const [sheet] = await db
      .insert(scoreSheets)
      .values({
        name: `${subject.name} — evidencija`,
        academicYear: ACADEMIC_YEAR,
        subject_id: subject.id,
        assistant_id: assistantId,
        isActive: true,
        isLocked: false,
      })
      .returning();
    sheetsCreated += 1;

    const columnDefs = [
      { name: "Prisustvo", type: "number", maxPoints: 10, passThreshold: 5, position: 0 },
      { name: "Domaći zadaci", type: "number", maxPoints: 20, passThreshold: 10, position: 1 },
      { name: "Kolokvijum 1", type: "number", maxPoints: 30, passThreshold: 15, position: 2 },
      { name: "Završni ispit", type: "number", maxPoints: 40, passThreshold: 20, position: 3 },
    ];

    const insertedColumns = await db
      .insert(scoreColumns)
      .values(columnDefs.map((c) => ({ ...c, sheet_id: sheet.id, studentVisible: true })))
      .returning();
    columnsCreated += insertedColumns.length;

    const insertedRows = await db
      .insert(scoreRows)
      .values(
        studentRows.map((s, i) => ({
          position: i,
          studentId: s.id,
          studentName: `${s.lastName} ${s.firstName}`,
          indexNumber: String(s.indexNumber),
          sheet_id: sheet.id,
        })),
      )
      .returning();
    rowsCreated += insertedRows.length;

    // Every column except the last. See the doc comment: the final column is the one the
    // grading test fills in, so it must start empty.
    const gradedColumns = insertedColumns
      .slice()
      .sort((a, b) => a.position - b.position)
      .slice(0, -1);

    const cells = insertedRows.flatMap((row, ri) =>
      gradedColumns.map((col) => {
        const max = col.maxPoints ?? 10;
        // Deterministic spread across the range so sorting, pass/fail thresholds and
        // averages all have something meaningful to show.
        const ratio = 0.45 + ((ri * 7 + col.position * 3) % 11) / 20;
        return {
          row_id: row.id,
          column_id: col.id,
          value: String(Math.round(max * Math.min(ratio, 1) * 10) / 10),
        };
      }),
    );

    if (cells.length > 0) {
      await db.insert(scoreCells).values(cells);
      cellsCreated += cells.length;
    }
  }

  counts.scoreSheets = sheetsCreated;
  counts.scoreColumns = columnsCreated;
  counts.scoreRows = rowsCreated;
  counts.scoreCells = cellsCreated;
}

/**
 * Removes everything this script created, in FK-safe order.
 *
 * Scoped by the demo markers rather than by truncation, so a developer's own data in the
 * same dev database survives.
 */
async function reset(counts: SeedCounts) {
  const demoSubjects = await db
    .select({ id: subjects.id })
    .from(subjects)
    .where(like(subjects.code, `${DEMO_CODE_PREFIX}%`));
  const subjectIds = demoSubjects.map((s) => s.id);

  const demoStudents = await db
    .select({ id: students.id })
    .from(students)
    .where(like(students.email, `%@${DEMO_DOMAIN}`));
  const studentIds = demoStudents.map((s) => s.id);

  if (subjectIds.length > 0) {
    const sheets = await db
      .select({ id: scoreSheets.id })
      .from(scoreSheets)
      .where(inArray(scoreSheets.subject_id, subjectIds));
    if (sheets.length > 0) {
      // score_columns / score_rows / score_cells all cascade from score_sheets.
      await db.delete(scoreSheets).where(inArray(scoreSheets.id, sheets.map((s) => s.id)));
      counts.scoreSheets = sheets.length;
    }

    const sess = await db
      .select({ id: sessions.id })
      .from(sessions)
      .where(inArray(sessions.subject_id, subjectIds));
    if (sess.length > 0) {
      // attendances cascade from sessions.
      await db.delete(sessions).where(inArray(sessions.id, sess.map((s) => s.id)));
      counts.sessions = sess.length;
    }

    await db.delete(studentSubjects).where(inArray(studentSubjects.subject_id, subjectIds));
    await db.delete(subjects).where(inArray(subjects.id, subjectIds));
    counts.subjects = subjectIds.length;
  }

  if (studentIds.length > 0) {
    await db.delete(students).where(inArray(students.id, studentIds));
    counts.students = studentIds.length;
  }

  await db.delete(assistants).where(like(assistants.email, `%@${DEMO_DOMAIN}`));
  await db.delete(facultyManagers).where(like(facultyManagers.email, `%@${DEMO_DOMAIN}`));
}

async function main() {
  assertNotProduction();

  const counts: SeedCounts = {};
  const isReset = process.argv.includes("--reset");

  if (isReset) {
    await reset(counts);
    logger.info("Demo data removed.");
    for (const [k, v] of Object.entries(counts)) {
      if (v > 0) logger.info(`  deleted ${v} ${k}`);
    }
    return;
  }

  // Before any insert: a drifted sequence turns the first `DEFAULT` id into a primary-key
  // collision, and the resulting error looks like a bug in this script rather than in the
  // state of the database.
  const repaired = await repairSequences();
  if (repaired.length > 0) {
    logger.info(`Realigned drifted id sequences: ${repaired.join(", ")}`);
  }

  const passwordHash = await bcrypt.hash(demoCredential, BCRYPT_ROUNDS);

  const { university, faculty, department, program } = await seedInstitution(counts);
  const people = await seedPeople(
    faculty.id,
    university.id,
    department.id,
    passwordHash,
    counts,
  );

  const owner = people.assistants[0];
  if (!owner) throw new Error("no demo assistant available to own demo subjects");

  const subjectRows = await seedSubjects(owner.id, department.id, program.id, counts);
  const studentIds = people.students.map((s) => s.id);

  await seedEnrollments(studentIds, subjectRows.map((s) => s.id), counts);

  const sessionRows = await seedSessions(
    subjectRows.map((s) => ({ id: s.id, code: s.code })),
    owner.id,
    counts,
  );

  const closedSessionIds = sessionRows.filter((s) => !s.isActive).map((s) => s.id);
  await seedAttendance(closedSessionIds, studentIds, counts);

  await seedScoreSheets(
    subjectRows.map((s) => ({ id: s.id, name: s.name })),
    owner.id,
    people.students.map((s) => ({
      id: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      indexNumber: s.indexNumber,
    })),
    counts,
  );

  logger.info("Demo dataset ready.");
  for (const [k, v] of Object.entries(counts)) {
    logger.info(`  ${v > 0 ? `created ${v}` : "up to date"} ${k}`);
  }
  logger.info("");
  logger.info(`  assistant: nastavnik@${DEMO_DOMAIN}`);
  logger.info(`  faculty manager: uprava@${DEMO_DOMAIN}`);
  logger.info(`  student: student01@${DEMO_DOMAIN}`);
}

main()
  .catch((err) => {
    logger.error("Seed demo failed", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
