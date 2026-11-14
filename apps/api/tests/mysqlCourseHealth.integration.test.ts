import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { inArray, sql } from "drizzle-orm";
import Redis from "ioredis";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import {
  attemptAnswers,
  assistants,
  faculties,
  questionBanks,
  questionOptions,
  questions,
  quizAttempts,
  quizzes,
  studentSubjects,
  students,
  subjects,
  universities,
} from "../src/Infrastructure/db/schema";
import type { ILogger } from "../src/Domain/ports/ILogger";
import type { TenantContext } from "../src/Infrastructure/tenancy/tenantContext";

test("CourseHealth MySQL aggregates quiz correctness and enforces tenant scope", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const uuid = randomUUID();
  const label = `mysql-course-health-${uuid}`;
  const attemptIds: number[] = [];
  let universityId: number | undefined;
  let facultyId: number | undefined;
  let assistantId: number | undefined;
  let subjectId: number | undefined;
  let studentId: number | undefined;
  let bankId: number | undefined;
  let questionId: number | undefined;
  let correctOptionId: number | undefined;
  let wrongOptionId: number | undefined;
  let quizId: number | undefined;
  const logger: ILogger = { info() {}, warn() {}, error() {}, debug() {} };

  try {
    const [university] = await db.insert(universities).values({
      name: `${label} university`,
      shortName: `${label} university`,
    }).$returningId();
    universityId = university.id;

    const [faculty] = await db.insert(faculties).values({
      universityId,
      name: `${label} faculty`,
      shortName: `${label} faculty`,
    }).$returningId();
    facultyId = faculty.id;

    const [assistant] = await db.insert(assistants).values({
      email: `${label}@example.invalid`,
      passwordHash: "synthetic-test-only",
      firstName: "Synthetic",
      lastName: "Assistant",
      universityId,
      facultyId,
    }).$returningId();
    assistantId = assistant.id;

    const [subject] = await db.insert(subjects).values({
      name: `${label} subject`,
      code: label.slice(-20),
      academicYear: "2098/2099",
      assistant_id: assistantId,
    }).$returningId();
    subjectId = subject.id;

    const [student] = await db.insert(students).values({
      indexNumber: Number.parseInt(uuid.replace(/-/g, "").slice(-7), 16) + 1,
      enrollmentYear: 2098,
      firstName: "Synthetic",
      lastName: "Learner",
      email: `${label}-learner@example.invalid`,
      passwordHash: "synthetic-test-only",
      universityId,
      facultyId,
    }).$returningId();
    studentId = student.id;
    await db.insert(studentSubjects).values({ student_id: studentId, subject_id: subjectId });

    const [bank] = await db.insert(questionBanks).values({
      name: `${label} bank`,
      subject_id: subjectId,
      assistant_id: assistantId,
    }).$returningId();
    bankId = bank.id;

    const [question] = await db.insert(questions).values({ bank_id: bankId, text: `${label} question` }).$returningId();
    questionId = question.id;
    const [correctOption] = await db.insert(questionOptions).values({
      question_id: questionId,
      text: "synthetic correct option",
      is_correct: true,
    }).$returningId();
    correctOptionId = correctOption.id;
    const [wrongOption] = await db.insert(questionOptions).values({
      question_id: questionId,
      text: "synthetic wrong option",
      is_correct: false,
    }).$returningId();
    wrongOptionId = wrongOption.id;

    const now = new Date();
    const closesAt = new Date(now.getTime() - 60_000);
    const [quiz] = await db.insert(quizzes).values({
      title: `${label} quiz`,
      subject_id: subjectId,
      assistant_id: assistantId,
      closesAt,
    }).$returningId();
    quizId = quiz.id;

    for (const submittedAt of [now, now, now, now, null] as const) {
      const [attempt] = await db.insert(quizAttempts).values({
        quiz_id: quizId,
        student_id: studentId,
        submittedAt,
        startedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      }).$returningId();
      attemptIds.push(attempt.id);
    }
    await db.insert(attemptAnswers).values([
      { attempt_id: attemptIds[0], question_id: questionId, selectedOptions: [correctOptionId, correctOptionId] },
      { attempt_id: attemptIds[1], question_id: questionId, selectedOptions: [wrongOptionId] },
      { attempt_id: attemptIds[2], question_id: questionId, selectedOptions: [] },
      { attempt_id: attemptIds[3], question_id: questionId, selectedOptions: [correctOptionId, 2_147_483_647] },
      { attempt_id: attemptIds[4], question_id: questionId, selectedOptions: [correctOptionId] },
    ]);

    const { CourseHealthRepository } = await import("../src/Infrastructure/repositories/courseHealth/CourseHealthRepository");
    const repository = new CourseHealthRepository(logger);
    const tenant: TenantContext = { universityId, facultyId };
    const result = await repository.getSubjectSnapshot(subjectId, tenant);
    if (!result.ok) throw result.error.cause;
    assert.equal(result.ok, true);
    if (!result.ok || !result.value) throw new Error("Expected a synthetic course-health snapshot");

    const snapshot = result.value;
    assert.equal(snapshot.enrolledStudents, 1);
    assert.equal(snapshot.quizzes.length, 1);
    assert.deepEqual(snapshot.quizzes[0], {
      quizId,
      title: `${label} quiz`,
      opensAt: null,
      closesAt,
      durationMinutes: null,
      startedAttempts: 5,
      submittedAttempts: 4,
      abandonedAttempts: 1,
      answeredQuestions: 4,
      wrongAnswers: 3,
    });
    assert.ok(snapshot.quizzes[0].closesAt instanceof Date);
    assert.deepEqual(snapshot.activities, []);
    assert.equal(snapshot.publishedMaterials, 0);
    const serialized = JSON.stringify(snapshot);
    assert.equal(serialized.includes("Synthetic"), false);
    assert.equal(serialized.includes(`${label}-learner@example.invalid`), false);
    assert.equal(serialized.includes('"studentId"'), false);
    assert.equal(serialized.includes('"firstName"'), false);
    assert.equal(serialized.includes('"lastName"'), false);

    const wrongFaculty = await repository.getSubjectSnapshot(subjectId, { universityId, facultyId: facultyId + 1_000_000 });
    assert.equal(wrongFaculty.ok, true);
    if (wrongFaculty.ok) assert.equal(wrongFaculty.value, null);

    const wrongUniversity = await repository.getSubjectSnapshot(subjectId, { universityId: universityId + 1_000_000, facultyId });
    assert.equal(wrongUniversity.ok, true);
    if (wrongUniversity.ok) assert.equal(wrongUniversity.value, null);

    const valkeyUrl = process.env.TAPIZ_TEST_VALKEY_URL;
    if (!valkeyUrl) return;
    assert.match(valkeyUrl, /^redis:\/\/127\.0\.0\.1:\d+\/?$/);
    const { getValkeyClient, setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
    const { bufferSubmission, committedSubmitKey, pendingSubmitKey, attemptCounterKey, pendingSubmitsSetKey } = await import("../src/Infrastructure/cache/quizSubmitBuffer");
    const { flushPendingSubmissions } = await import("../src/Infrastructure/cache/quizSubmitPersister");
    const redis = new Redis(valkeyUrl, { db: 5 });
    const bufferKeys: string[] = [];
    setValkeyClient(redis);
    try {
      await db.delete(quizAttempts).where(inArray(quizAttempts.id, [attemptIds[4]]));
      // Extend this fixture with two fresh attempts for the actual buffer-to-SQL path.
      const [newQuiz] = await db.insert(quizzes).values({
        title: `${label} buffer quiz`, subject_id: subjectId, assistant_id: assistantId,
      }).$returningId();
      const [first] = await db.insert(quizAttempts).values({
        quiz_id: newQuiz.id, student_id: studentId,
      }).$returningId();
      attemptIds.push(first.id);
      const [otherQuiz] = await db.insert(quizzes).values({
        title: `${label} buffer quiz 2`, subject_id: subjectId, assistant_id: assistantId,
      }).$returningId();
      const [second] = await db.insert(quizAttempts).values({
        quiz_id: otherQuiz.id, student_id: studentId,
      }).$returningId();
      attemptIds.push(second.id);
      const submission = {
        attemptId: first.id, studentId, quizId: newQuiz.id, score: 0.5, maxScore: 1,
        scoreColumnId: null, submittedAt: "2026-01-02T03:04:05.123456Z",
        answers: [{ questionId, selectedOptions: [correctOptionId] }],
      };
      const invalid = {
        ...submission, attemptId: second.id, quizId: otherQuiz.id,
        answers: [{ questionId: 2_147_483_647, selectedOptions: [] }],
      };
      bufferKeys.push(
        pendingSubmitKey(first.id), committedSubmitKey(first.id), attemptCounterKey(newQuiz.id, studentId),
        pendingSubmitKey(second.id), committedSubmitKey(second.id), attemptCounterKey(otherQuiz.id, studentId),
      );
      assert.equal(await bufferSubmission(submission, 3600), "ok");
      assert.equal(await bufferSubmission(invalid, 3600), "ok");
      const { ScoreCellRepository } = await import("../src/Infrastructure/repositories/scoresheet/ScoreCellRepository");
      const deps = { db, logger, scoreCellRepo: new ScoreCellRepository(db) };
      assert.deepEqual(await flushPendingSubmissions(getValkeyClient(), deps), { flushed: 1, skipped: 1 });
      assert.equal(await redis.get(pendingSubmitKey(first.id)), null);
      await redis.del(committedSubmitKey(first.id), attemptCounterKey(newQuiz.id, studentId));
      assert.equal(await bufferSubmission({
        ...submission, score: 1, answers: [{ questionId, selectedOptions: [wrongOptionId] }],
      }, 3600), "ok");
      assert.deepEqual(await flushPendingSubmissions(getValkeyClient(), deps), { flushed: 1, skipped: 0 });
      const [rows] = await db.execute(sql`
        SELECT id, score, CAST(submittedAt AS CHAR) AS submitted
        FROM quiz_attempts WHERE id IN (${first.id}, ${second.id}) ORDER BY id
      `);
      const data = rows as unknown as { id: number; score: number | null; submitted: string | null }[];
      assert.deepEqual(data.map(({ score, submitted }) => [score, submitted]), [[0.5, "2026-01-02 03:04:05.123456"], [null, null]]);
      const [answer] = await db.select().from(attemptAnswers).where(inArray(attemptAnswers.attempt_id, [first.id]));
      assert.deepEqual(answer?.selectedOptions, [correctOptionId]);
    } finally {
      try {
        if (bufferKeys.length) {
          await redis.srem(pendingSubmitsSetKey(), ...bufferKeys);
          await redis.del(...bufferKeys);
        }
      } finally {
        redis.disconnect();
        setValkeyClient(null);
      }
    }
  } finally {
    // The repository uses the application pool, so fixtures are committed and explicitly
    // removed in child-first order instead of relying on an unrelated transaction rollback.
    if (attemptIds.length) {
      await db.delete(attemptAnswers).where(inArray(attemptAnswers.attempt_id, attemptIds));
      await db.delete(quizAttempts).where(inArray(quizAttempts.id, attemptIds));
    }
    if (studentId !== undefined && subjectId !== undefined) {
      await db.delete(studentSubjects).where(inArray(studentSubjects.student_id, [studentId]));
    }
    if (subjectId !== undefined) await db.delete(quizzes).where(inArray(quizzes.subject_id, [subjectId]));
    if (questionId !== undefined) await db.delete(questionOptions).where(inArray(questionOptions.question_id, [questionId]));
    if (questionId !== undefined) await db.delete(questions).where(inArray(questions.id, [questionId]));
    if (bankId !== undefined) await db.delete(questionBanks).where(inArray(questionBanks.id, [bankId]));
    if (subjectId !== undefined) await db.delete(subjects).where(inArray(subjects.id, [subjectId]));
    if (studentId !== undefined) await db.delete(students).where(inArray(students.id, [studentId]));
    if (assistantId !== undefined) await db.delete(assistants).where(inArray(assistants.id, [assistantId]));
    if (facultyId !== undefined) await db.delete(faculties).where(inArray(faculties.id, [facultyId]));
    if (universityId !== undefined) await db.delete(universities).where(inArray(universities.id, [universityId]));
    await closeDb();
  }
});
