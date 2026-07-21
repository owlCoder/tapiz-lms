import { asc, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import type {
  QuestionBankDetailDto,
  QuestionBankSummaryDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import { questionBanks, questions } from "../../db/schema";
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
  const result = await db.execute(sql`
    SELECT qb.id, qb.name, qb.subject_id, qb."createdAt", qb."updatedAt",
           COUNT(q.id)::int AS "questionCount",
           (qb.subject_id != ${subjectId}) AS "isLinked"
    FROM question_banks qb
    LEFT JOIN questions q ON q.bank_id = qb.id
    WHERE qb.subject_id = ${subjectId}
       OR EXISTS (SELECT 1 FROM question_bank_subjects qbs WHERE qbs.bank_id = qb.id AND qbs.subject_id = ${subjectId})
    GROUP BY qb.id
    ORDER BY qb."createdAt" ASC
  `);
  return (result.rows as unknown as BankSummaryRow[]).map(mapBankSummaryRow);
}

export async function loadPagedBankSummariesBySubject(
  db: Db,
  subjectId: number,
  query: PageQuery,
): Promise<PageResult<QuestionBankSummaryDto>> {
  const totalResult = await db.execute(sql`
    SELECT COUNT(DISTINCT qb.id)::int AS total
    FROM question_banks qb
    WHERE qb.subject_id = ${subjectId}
       OR EXISTS (SELECT 1 FROM question_bank_subjects qbs WHERE qbs.bank_id = qb.id AND qbs.subject_id = ${subjectId})
  `);
  const totalNum = Number((totalResult.rows[0] as { total: number }).total);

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
  const result = await db.execute(sql`
    SELECT qb.id, qb.name, qb.subject_id, qb."createdAt", qb."updatedAt",
           COUNT(q.id)::int AS "questionCount",
           (qb.subject_id != ${subjectId}) AS "isLinked"
    FROM question_banks qb
    LEFT JOIN questions q ON q.bank_id = qb.id
    WHERE qb.subject_id = ${subjectId}
       OR EXISTS (SELECT 1 FROM question_bank_subjects qbs WHERE qbs.bank_id = qb.id AND qbs.subject_id = ${subjectId})
    GROUP BY qb.id
    ORDER BY qb."createdAt" ASC
    LIMIT ${query.limit}
    OFFSET ${(query.page - 1) * query.limit}
  `);
  return (result.rows as unknown as BankSummaryRow[]).map(mapBankSummaryRow);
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
