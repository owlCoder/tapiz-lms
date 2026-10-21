import { and, asc, eq, gt, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  questionBanks,
  questions,
  questionOptions,
  questionTags,
  questionTagAssignments,
  quizAttempts,
  quizQuestions,
  quizzes,
  students,
} from "../../db/schema";
import type {
  BankAttemptExportRowDto,
  BankDeleteSummaryDto,
  ImportBankDto,
  ImportBankResultDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import { insertAndReturn } from "../shared/mysqlWrites";

export async function assistantOwnsBank(db: Db, id: number, assistantId: number): Promise<boolean> {
  const bankRows = await db
    .select({ id: questionBanks.id })
    .from(questionBanks)
    .where(and(eq(questionBanks.id, id), eq(questionBanks.assistant_id, assistantId)))
    .limit(1);

  return bankRows.length > 0;
}

export async function hasRecentActiveAttemptsForBank(db: Db, bankId: number): Promise<boolean> {
  const cutoff = new Date(Date.now() - 3 * 60 * 60 * 1000);
  const activeAttempts = await db
    .select({ id: quizAttempts.id })
    .from(quizQuestions)
    .innerJoin(quizAttempts, eq(quizAttempts.quiz_id, quizQuestions.quiz_id))
    .where(and(
      inArray(
        quizQuestions.question_id,
        db.select({ id: questions.id }).from(questions).where(eq(questions.bank_id, bankId)),
      ),
      isNull(quizAttempts.submittedAt),
      gt(quizAttempts.startedAt, cutoff),
    ))
    .limit(1);

  return activeAttempts.length > 0;
}

export async function deleteBankGraph(db: Db, bankId: number): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(quizzes).where(
      inArray(
        quizzes.id,
        tx.select({ quiz_id: quizQuestions.quiz_id })
          .from(quizQuestions)
          .where(
            inArray(
              quizQuestions.question_id,
              tx.select({ id: questions.id }).from(questions).where(eq(questions.bank_id, bankId)),
            ),
          ),
      ),
    );
    await tx.delete(questionBanks).where(eq(questionBanks.id, bankId));
  });
}

export async function importQuestionBankGraph(
  db: Db,
  dto: ImportBankDto,
): Promise<ImportBankResultDto> {
  return db.transaction(async (tx) => {
    const bankRow = await insertAndReturn(tx, questionBanks,
      { name: dto.name, subject_id: dto.subjectId, assistant_id: dto.assistantId });

    const [{ startPos }] = await tx
      .select({ startPos: sql<number>`COALESCE(MAX(${questions.position}), -1) + 1` })
      .from(questions)
      .where(eq(questions.bank_id, bankRow.id));

    const questionIds: Array<{ id: number }> = dto.questions.length > 0
      ? await tx.insert(questions).values(dto.questions.map((q, i) => ({
        bank_id: bankRow.id,
        text: q.text,
        type: q.type,
        points: q.points,
        explanation: q.explanation ?? null,
        position: startPos + i,
      }))).$returningId() as unknown as Array<{ id: number }>
      : [];
    const insertedQuestions = questionIds.length > 0
      ? await tx.select().from(questions).where(inArray(questions.id, questionIds.map((row) => row.id))).orderBy(asc(questions.position))
      : [];

    const optionInserts = insertedQuestions.flatMap((qRow, qi) =>
      dto.questions[qi].options.map((o, oi) => ({
        question_id: qRow.id,
        text: o.text,
        is_correct: o.is_correct,
        position: oi,
      })),
    );
    if (optionInserts.length > 0) {
      await tx.insert(questionOptions).values(optionInserts);
    }

    const uniqueTags = new Map<string, { name: string; color: string }>();
    for (const question of dto.questions) {
      for (const tag of question.tags ?? []) {
        const key = tag.name.trim().toLowerCase();
        if (key && !uniqueTags.has(key)) {
          uniqueTags.set(key, { name: tag.name.trim(), color: tag.color });
        }
      }
    }

    const tagIdByKey = new Map<string, number>();
    if (uniqueTags.size > 0) {
      const tagIds = await tx.insert(questionTags).values([...uniqueTags.values()].map((tag) => ({
          bank_id: bankRow.id,
          name: tag.name,
          color: tag.color,
        }))).$returningId() as unknown as Array<{ id: number }>;
      const insertedTags = await tx.select().from(questionTags).where(inArray(questionTags.id, tagIds.map((tag) => tag.id)));

      insertedTags.forEach((tag) => tagIdByKey.set(tag.name.trim().toLowerCase(), tag.id));
    }

    // Tag names match case-insensitively, so "Algebra" and "algebra" on one question are one tag;
    // (question_id, tag_id) is the primary key.
    const assignments = insertedQuestions.flatMap((qRow, qi) =>
      [...new Set((dto.questions[qi].tags ?? [])
        .map((tag) => tagIdByKey.get(tag.name.trim().toLowerCase()))
        .filter((tagId): tagId is number => tagId !== undefined))]
        .map((tag_id) => ({ question_id: qRow.id, tag_id })),
    );
    if (assignments.length > 0) {
      await tx.insert(questionTagAssignments).values(assignments);
    }

    return { id: bankRow.id, name: bankRow.name, questionCount: insertedQuestions.length };
  });
}

export async function loadDeleteSummary(
  db: Db,
  bankId: number,
): Promise<BankDeleteSummaryDto> {
  const bankQuestionIds = db
    .select({ id: questions.id })
    .from(questions)
    .where(eq(questions.bank_id, bankId));

  const quizIdsForBank = db
    .select({ quiz_id: quizQuestions.quiz_id })
    .from(quizQuestions)
    .where(inArray(quizQuestions.question_id, bankQuestionIds));

  const [{ total }] = await db
    .select({ total: sql<number>`cast(count(*) as integer)` })
    .from(quizAttempts)
    .where(and(
      inArray(quizAttempts.quiz_id, quizIdsForBank),
      isNotNull(quizAttempts.submittedAt)),
    );

  const totalAttempts = Number(total ?? 0);
  if (totalAttempts === 0) {
    return { hasCompletedAttempts: false, hasUnscoredAttempts: false, totalAttempts: 0 };
  }

  const unscoredRow = await db
    .select({ id: quizAttempts.id })
    .from(quizAttempts)
    .innerJoin(quizzes, eq(quizzes.id, quizAttempts.quiz_id))
    .where(and(
      inArray(quizAttempts.quiz_id, quizIdsForBank),
      isNotNull(quizAttempts.submittedAt),
      isNull(quizzes.scoreColumnId),
    ))
    .limit(1);

  return {
    hasCompletedAttempts: true,
    hasUnscoredAttempts: unscoredRow.length > 0,
    totalAttempts,
  };
}

export async function loadAttemptsExport(
  db: Db,
  bankId: number,
): Promise<BankAttemptExportRowDto[]> {
  const bankQuestionIds = db
    .select({ id: questions.id })
    .from(questions)
    .where(eq(questions.bank_id, bankId));

  const rows = await db
    .select({
      quizTitle: quizzes.title,
      studentIndex: students.indexNumber,
      smer: students.smer,
      enrollmentYear: students.enrollmentYear,
      firstName: students.firstName,
      lastName: students.lastName,
      score: quizAttempts.score,
      maxScore: quizAttempts.maxScore,
      submittedAt: quizAttempts.submittedAt,
    })
    .from(quizAttempts)
    .innerJoin(quizzes, eq(quizzes.id, quizAttempts.quiz_id))
    .innerJoin(students, eq(students.id, quizAttempts.student_id))
    .innerJoin(quizQuestions, eq(quizQuestions.quiz_id, quizAttempts.quiz_id))
    .where(and(
      inArray(quizQuestions.question_id, bankQuestionIds),
      isNotNull(quizAttempts.submittedAt),
    ))
    .groupBy(
      quizAttempts.id,
      quizzes.title,
      students.indexNumber,
      students.smer,
      students.enrollmentYear,
      students.firstName,
      students.lastName,
      quizAttempts.score,
      quizAttempts.maxScore,
      quizAttempts.submittedAt,
    )
    .orderBy(asc(quizzes.title), asc(students.indexNumber));

  return rows.map((row) => ({
    quizTitle: row.quizTitle,
    studentIndex: row.studentIndex,
    smer: row.smer,
    enrollmentYear: row.enrollmentYear,
    firstName: row.firstName,
    lastName: row.lastName,
    score: row.score ?? 0,
    maxScore: row.maxScore ?? 0,
    submittedAt: row.submittedAt!.toISOString(),
  }));
}
