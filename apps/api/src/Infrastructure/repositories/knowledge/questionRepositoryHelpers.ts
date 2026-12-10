import { and, asc, count, eq, like, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  questionOptions,
  questions,
  questionTagAssignments,
  questionTags,
  quizAttempts,
  quizQuestions,
} from "../../db/schema";
import type {
  CreateQuestionDto,
  QuestionDetailDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import type { PageQuery } from "../../../shared/pagination";
import { invalidate } from "../../cache/cacheHelper";
import { quizDetailKey, quizQuestionsKey } from "../../cache/quizCacheKeys";
import { loadOptionsByQuestion, mapQuestionDetailDto } from "./questionRowMapper";

export function groupById<T>(items: T[], keyFn: (item: T) => number): Map<number, T[]> {
  const map = new Map<number, T[]>();
  for (const item of items) {
    const key = keyFn(item);
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }
  return map;
}

export async function linkedQuizIds(db: Db, questionId: number): Promise<number[]> {
  const rows = await db
    .select({ quizId: quizQuestions.quiz_id })
    .from(quizQuestions)
    .where(eq(quizQuestions.question_id, questionId));

  return [...new Set(rows.map((row) => row.quizId))];
}

export async function hasStartedAttempts(db: Db, questionId: number): Promise<boolean> {
  const rows = await db
    .select({ id: quizAttempts.id })
    .from(quizQuestions)
    .innerJoin(quizAttempts, eq(quizAttempts.quiz_id, quizQuestions.quiz_id))
    .where(eq(quizQuestions.question_id, questionId))
    .limit(1);

  return rows.length > 0;
}

export async function invalidateQuizCaches(quizIds: number[]): Promise<void> {
  if (quizIds.length === 0) return;

  await Promise.all(quizIds.flatMap((quizId) => [
    invalidate(quizDetailKey(quizId)),
    invalidate(quizQuestionsKey(quizId)),
  ]));
}

export async function insertQuestionOptions(
  db: Db,
  questionId: number,
  options: Array<{ text: string; is_correct: boolean }>,
): Promise<(typeof questionOptions.$inferSelect)[]> {
  if (options.length === 0) return [];

  await db.insert(questionOptions).values(options.map((option, index) => ({
      question_id: questionId,
      text: option.text,
      is_correct: option.is_correct,
      position: index,
    })));
  return db.select().from(questionOptions).where(eq(questionOptions.question_id, questionId)).orderBy(asc(questionOptions.position));
}

export async function buildBulkQuestions(
  db: Db,
  bankId: number,
  inputQuestions: CreateQuestionDto[],
): Promise<QuestionDetailDto[]> {
  return db.transaction(async (tx) => {
    const [{ maxPos }] = await tx
      .select({ maxPos: sql<number>`COALESCE(MAX(${questions.position}), -1) + 1` })
      .from(questions)
      .where(eq(questions.bank_id, bankId));

    const inserted = await tx.insert(questions).values(
        inputQuestions.map((dto, index) => ({
          bank_id: bankId,
          text: dto.text,
          type: dto.type,
          points: dto.points,
          explanation: dto.explanation ?? null,
          position: maxPos + index,
        })),
      ).$returningId() as unknown as Array<{ id: number }>;
    const insertedIds = inserted.map((row) => row.id);
    const insertedQuestions = await tx.select().from(questions).where(inArray(questions.id, insertedIds)).orderBy(asc(questions.position));

    const optionInserts = insertedQuestions.flatMap((questionRow, questionIndex) =>
      inputQuestions[questionIndex].options.map((option, optionIndex) => ({
        question_id: questionRow.id,
        text: option.text,
        is_correct: option.is_correct,
        position: optionIndex,
      })),
    );

    const insertedOptions = optionInserts.length > 0
      ? (await tx.insert(questionOptions).values(optionInserts), await tx.select().from(questionOptions).where(inArray(questionOptions.question_id, insertedIds)).orderBy(asc(questionOptions.position)))
      : [];

    const optionsByQuestion = groupById(insertedOptions, (option) => option.question_id);
    return insertedQuestions.map((questionRow) =>
      mapQuestionDetailDto(questionRow, optionsByQuestion.get(questionRow.id) ?? []),
    );
  });
}

export async function loadQuestionTags(
  db: Db,
  questionIds: number[],
): Promise<Map<number, Array<{ id: number; name: string; color: string }>>> {
  const tagsByQuestion = new Map<number, Array<{ id: number; name: string; color: string }>>();
  if (questionIds.length === 0) return tagsByQuestion;

  const tagRows = await db
    .select({
      questionId: questionTagAssignments.question_id,
      id: questionTags.id,
      name: questionTags.name,
      color: questionTags.color,
    })
    .from(questionTagAssignments)
    .innerJoin(questionTags, eq(questionTagAssignments.tag_id, questionTags.id))
    .where(inArray(questionTagAssignments.question_id, questionIds))
    .orderBy(asc(questionTags.name));

  for (const row of tagRows) {
    const existing = tagsByQuestion.get(row.questionId) ?? [];
    existing.push({ id: row.id, name: row.name, color: row.color });
    tagsByQuestion.set(row.questionId, existing);
  }

  return tagsByQuestion;
}

export async function loadPagedQuestionDetails(
  db: Db,
  bankId: number,
  query: PageQuery & { search?: string },
): Promise<{
  data: QuestionDetailDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const searchFilter = query.search
    ? like(questions.text, `%${query.search}%`)
    : undefined;
  const where = searchFilter
    ? and(eq(questions.bank_id, bankId), searchFilter)
    : eq(questions.bank_id, bankId);

  const [[{ total }], questionRows] = await Promise.all([
    db.select({ total: count(questions.id) }).from(questions).where(where),
    db.select().from(questions).where(where)
      .orderBy(asc(questions.position), asc(questions.id))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit),
  ]);

  const questionIds = questionRows.map((question) => question.id);
  const [optionsByQuestion, tagsByQuestion] = await Promise.all([
    loadOptionsByQuestion(db, questionIds),
    loadQuestionTags(db, questionIds),
  ]);

  const totalNum = Number(total);
  return {
    data: questionRows.map((question) => ({
      ...mapQuestionDetailDto(question, optionsByQuestion.get(question.id) ?? []),
      tags: tagsByQuestion.get(question.id) ?? [],
    })),
    total: totalNum,
    page: query.page,
    limit: query.limit,
    totalPages: Math.ceil(totalNum / query.limit),
  };
}
