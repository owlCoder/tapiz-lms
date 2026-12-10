import { asc, count, eq, inArray, or, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import type {
  QuestionBankDetailDto,
  QuestionBankSummaryDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import { questionBanks, questionBankSubjects, questions } from "../../db/schema";
import { loadOptionsByQuestion, mapQuestionDetailDto } from "./questionRowMapper";
import { loadQuestionTags } from "./questionRepositoryHelpers";

interface BankSummaryRow {
  id: number;
  name: string;
  subject_id: number;
  questionCount: number;
  createdAt: Date;
  updatedAt: Date;
  isLinked: boolean;
}

function mapBankSummaryRow(row: BankSummaryRow): QuestionBankSummaryDto {
  return {
    id: row.id,
    name: row.name,
    subject_id: row.subject_id,
    questionCount: Number(row.questionCount),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    isLinked: row.isLinked,
  };
}

// Banks visible on `subjectId` = banks it owns (subject_id match) UNION banks linked to it
// via question_bank_subjects. `isLinked` is relative to the queried subject, not intrinsic
// to the bank row — the same bank is "owner" on its own subject and "linked" elsewhere.
export async function loadBankSummariesBySubject(
  db: Db,
  subjectId: number,
): Promise<QuestionBankSummaryDto[]> {
  const rows = await buildBankSummaryQuery(db, subjectId).orderBy(asc(questionBanks.createdAt));
  return rows.map((row) => mapBankSummaryRow({ ...row, questionCount: Number(row.questionCount), isLinked: Boolean(row.isLinked) }));
}

export async function loadPagedBankSummariesBySubject(
  db: Db,
  subjectId: number,
  query: PageQuery,
): Promise<PageResult<QuestionBankSummaryDto>> {
  const visible = or(eq(questionBanks.subject_id, subjectId), inArray(questionBanks.id,
    db.select({ id: questionBankSubjects.bank_id }).from(questionBankSubjects).where(eq(questionBankSubjects.subject_id, subjectId))));
  const [{ total }] = await db.select({ total: count(questionBanks.id) }).from(questionBanks).where(visible);
  const totalNum = Number(total);

  const rows = await loadBankSummariesBySubjectQuery(db, subjectId, query);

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
  const rows = await buildBankSummaryQuery(db, subjectId)
    .orderBy(asc(questionBanks.createdAt), asc(questionBanks.id)).limit(query.limit).offset((query.page - 1) * query.limit);
  return rows.map((row) => mapBankSummaryRow({ ...row, questionCount: Number(row.questionCount), isLinked: Boolean(row.isLinked) }));
}

function buildBankSummaryQuery(db: Db, subjectId: number) {
  const counts = db.select({ bankId: questions.bank_id, questionCount: count(questions.id).as("questionCount") })
    .from(questions).groupBy(questions.bank_id).as("question_counts");
  const visible = or(eq(questionBanks.subject_id, subjectId), inArray(questionBanks.id,
    db.select({ id: questionBankSubjects.bank_id }).from(questionBankSubjects).where(eq(questionBankSubjects.subject_id, subjectId))));
  return db.select({
    id: questionBanks.id, name: questionBanks.name, subject_id: questionBanks.subject_id,
    createdAt: questionBanks.createdAt, updatedAt: questionBanks.updatedAt,
    questionCount: sql<number>`COALESCE(${counts.questionCount}, 0)`,
    isLinked: sql<boolean>`${questionBanks.subject_id} <> ${subjectId}`,
  }).from(questionBanks).leftJoin(counts, eq(questionBanks.id, counts.bankId)).where(visible);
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
  const [optsByQuestion, tagsByQuestion] = await Promise.all([
    loadOptionsByQuestion(db, questionIds),
    loadQuestionTags(db, questionIds),
  ]);

  return {
    id: bank.id,
    name: bank.name,
    subject_id: bank.subject_id,
    questionCount: questionRows.length,
    createdAt: bank.createdAt,
    updatedAt: bank.updatedAt,
    // Detail is fetched by bankId with no subject context, so "linked" isn't meaningful here;
    // the list view (loadBankSummariesBySubject) is the one place isLinked carries real info.
    isLinked: false,
    questions: questionRows.map((q) => ({
      ...mapQuestionDetailDto(q, optsByQuestion.get(q.id) ?? []),
      tags: tagsByQuestion.get(q.id) ?? [],
    })),
  };
}
