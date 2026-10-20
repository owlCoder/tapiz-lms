import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";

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

    for (const submittedAt of [now, now, now, null] as const) {
      const [attempt] = await db.insert(quizAttempts).values({
        quiz_id: quizId,
        student_id: studentId,
        submittedAt,
        startedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      }).$returningId();
      attemptIds.push(attempt.id);
    }
    await db.insert(attemptAnswers).values([
      { attempt_id: attemptIds[0], question_id: questionId, selectedOptions: [correctOptionId] },
      { attempt_id: attemptIds[1], question_id: questionId, selectedOptions: [wrongOptionId] },
      { attempt_id: attemptIds[2], question_id: questionId, selectedOptions: [] },
      { attempt_id: attemptIds[3], question_id: questionId, selectedOptions: [correctOptionId] },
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
      startedAttempts: 4,
      submittedAttempts: 3,
      abandonedAttempts: 1,
      answeredQuestions: 3,
      wrongAnswers: 2,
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
    if (quizId !== undefined) await db.delete(quizzes).where(inArray(quizzes.id, [quizId]));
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
