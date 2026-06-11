import { asc, count, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import type {
  QuestionBankDetailDto,
  QuestionBankSummaryDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import { questionBanks, questions } from "../../db/schema";
import { loadOptionsByQuestion, mapQuestionDetailDto } from "./questionRowMapper";

export async function loadBankSummariesBySubject(
  db: Db,
  subjectId: number,
): Promise<QuestionBankSummaryDto[]> {
  return db
    .select({
      id: questionBanks.id,
      name: questionBanks.name,
      subject_id: questionBanks.subject_id,
      assistant_id: questionBanks.assistant_id,
      questionCount: count(questions.id),
      createdAt: questionBanks.createdAt,
      updatedAt: questionBanks.updatedAt,
    })
    .from(questionBanks)
    .leftJoin(questions, eq(questions.bank_id, questionBanks.id))
    .where(eq(questionBanks.subject_id, subjectId))
    .groupBy(questionBanks.id)
    .orderBy(asc(questionBanks.createdAt));
}

export async function loadPagedBankSummariesBySubject(
  db: Db,
  subjectId: number,
  query: PageQuery,
): Promise<PageResult<QuestionBankSummaryDto>> {
  const [{ total }] = await db
    .select({ total: sql<number>`count(distinct ${questionBanks.id})` })
    .from(questionBanks)
    .where(eq(questionBanks.subject_id, subjectId));

  const rows = await loadBankSummariesBySubjectQuery(db, subjectId, query);
  const totalNum = Number(total);

  return {
    data: rows,
    total: totalNum,
    page: query.page,
    limit: query.limit,
    totalPages: Math.ceil(totalNum / query.limit),
  };
}

async function loadBankSummariesBySubjectQuery(
  db: Db,
  subjectId: number,
  query: PageQuery,
): Promise<QuestionBankSummaryDto[]> {
  return db
    .select({
      id: questionBanks.id,
      name: questionBanks.name,
      subject_id: questionBanks.subject_id,
      assistant_id: questionBanks.assistant_id,
      questionCount: count(questions.id),
      createdAt: questionBanks.createdAt,
      updatedAt: questionBanks.updatedAt,
    })
    .from(questionBanks)
    .leftJoin(questions, eq(questions.bank_id, questionBanks.id))
    .where(eq(questionBanks.subject_id, subjectId))
    .groupBy(questionBanks.id)
    .orderBy(asc(questionBanks.createdAt))
    .limit(query.limit)
    .offset((query.page - 1) * query.limit);
}

export async function loadBankDetail(
  db: Db,
  id: number,
): Promise<QuestionBankDetailDto | null> {
  const bankRows = await db
    .select()
    .from(questionBanks)
    .where(eq(questionBanks.id, id))
    .limit(1);

  if (!bankRows[0]) return null;
  const bank = bankRows[0];

  const questionRows = await db
    .select()
    .from(questions)
    .where(eq(questions.bank_id, id))
    .orderBy(asc(questions.position));

  const questionIds = questionRows.map((q) => q.id);
  const optsByQuestion = await loadOptionsByQuestion(db, questionIds);

  return {
    id: bank.id,
    name: bank.name,
    subject_id: bank.subject_id,
    questionCount: questionRows.length,
    createdAt: bank.createdAt,
    updatedAt: bank.updatedAt,
    questions: questionRows.map((q) => mapQuestionDetailDto(q, optsByQuestion.get(q.id) ?? [])),
  };
}
