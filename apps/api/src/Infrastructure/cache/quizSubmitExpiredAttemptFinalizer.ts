import { sql } from "drizzle-orm";
import { scoreSubmission } from "../../Application/services/knowledge/quizScoringHelper";
import { cacheKey } from "../../shared/cacheKey";
import { quizQuestionsKey } from "./quizCacheKeys";
import { bufferSubmission, isSubmissionCommitted } from "./quizSubmitBuffer";
import { getValkeyClient } from "./valkeyClient";
import type { QuizSubmitFlushDeps } from "./quizSubmitFlushContext";

const FINALIZE_BATCH_SIZE = 200;
const ATTEMPT_DRAFT_KEY = (attemptId: number, studentId: number) =>
  cacheKey("attempt", attemptId, "draft", studentId);

type ExpiredAttemptRow = {
  attempt_id: number;
  student_id: number;
  quiz_id: number;
  question_order: number[];
  draft_answers: Record<number, number[]> | null;
  duration_minutes: number | null;
  closes_at: string | null;
  penalty_percent: number | null;
  score_column_id: number | null;
  started_at: string;
};

type QuizQuestionRow = {
  id: number;
  type: string;
  points: number;
  options: { id: number; is_correct: boolean }[];
};

async function loadQuestionsForQuiz(quizId: number, deps: QuizSubmitFlushDeps): Promise<QuizQuestionRow[]> {
  const db = deps.db;
  const valkey = getValkeyClient();

  try {
    const cached = await valkey.get(quizQuestionsKey(quizId)).catch(() => null);
    if (cached) return JSON.parse(cached) as QuizQuestionRow[];

    const [questionRows] = await db.execute(sql`
      SELECT q.id, q.type, q.points,
             COALESCE(
               JSON_ARRAYAGG(JSON_OBJECT('id', qo.id, 'is_correct', qo.is_correct)),
               JSON_ARRAY()
             ) AS options
      FROM quiz_questions qq
      JOIN questions q ON q.id = qq.question_id
      LEFT JOIN question_options qo ON qo.question_id = q.id
      WHERE qq.quiz_id = ${quizId}
      GROUP BY q.id, q.type, q.points
    `);
    return questionRows as unknown as QuizQuestionRow[];
  } catch {
    return [];
  }
}

export async function finalizeExpiredAttempts(deps: QuizSubmitFlushDeps): Promise<void> {
  const db = deps.db;
  const valkey = getValkeyClient();

  const [expiredRows] = await db.execute(sql`
    SELECT
      qa.id              AS attempt_id,
      qa.student_id,
      qa.quiz_id,
      qa.questionOrder AS question_order,
      qa.draftAnswers  AS draft_answers,
      q.durationMinutes AS duration_minutes,
      q.closesAt       AS closes_at,
      q.penaltyPercent AS penalty_percent,
      q.scoreColumnId  AS score_column_id,
      qa.startedAt     AS started_at
    FROM quiz_attempts qa
    JOIN quizzes q ON q.id = qa.quiz_id
    WHERE qa.submittedAt IS NULL
      AND (
        (q.durationMinutes IS NOT NULL AND DATE_ADD(qa.startedAt, INTERVAL q.durationMinutes MINUTE) < NOW())
        OR
        (q.closesAt IS NOT NULL AND q.closesAt < NOW())
      )
    LIMIT ${FINALIZE_BATCH_SIZE}
  `);

  if ((expiredRows as unknown as ExpiredAttemptRow[]).length === 0) return;

  const rows = expiredRows as unknown as ExpiredAttemptRow[];
  const quizIds = [...new Set(rows.map((row) => row.quiz_id))];
  const questionsByQuiz = new Map<number, QuizQuestionRow[]>();
  await Promise.all(quizIds.map(async (quizId) => {
    questionsByQuiz.set(quizId, await loadQuestionsForQuiz(quizId, deps));
  }));

  const counterTtlSeconds = 72 * 3600;
  let finalized = 0;

  await Promise.all(rows.map(async (row) => {
    try {
      if (await isSubmissionCommitted(row.attempt_id)) return;
      const buffered = await valkey.exists(
        cacheKey("quiz", "submit", "pending", row.attempt_id),
      ).catch(() => 0);
      if (buffered === 1) return;

      const allQuestions = questionsByQuiz.get(row.quiz_id) ?? [];
      const drawnIds = new Set(row.question_order);
      const drawnQuestions = allQuestions.filter((question) => drawnIds.has(question.id));

      let draftRecord: Record<number, number[]> = {};
      const draftRaw = await valkey.get(ATTEMPT_DRAFT_KEY(row.attempt_id, row.student_id)).catch(() => null);
      if (draftRaw) {
        try { draftRecord = JSON.parse(draftRaw); } catch { /* ignore */ }
      } else if (row.draft_answers) {
        draftRecord = row.draft_answers as Record<number, number[]>;
      }

      const draftDto = {
        answers: Object.entries(draftRecord).map(([questionId, options]) => ({
          questionId: Number(questionId),
          selectedOptions: Array.isArray(options) ? options : [],
        })),
      };

      const penaltyFactor = row.penalty_percent != null ? row.penalty_percent / 100 : 0;
      const { totalScore, maxScore, answers } = scoreSubmission(drawnQuestions, draftDto, penaltyFactor);

      await bufferSubmission({
        attemptId: row.attempt_id,
        studentId: row.student_id,
        quizId: row.quiz_id,
        score: totalScore,
        maxScore,
        answers,
        scoreColumnId: row.score_column_id ?? null,
        submittedAt: new Date().toISOString(),
      }, counterTtlSeconds);
      finalized++;
    } catch (err) {
      deps.logger.error(`[QuizSubmitBuffer.finalizeExpiredAttempts] attemptId=${row.attempt_id}`, err);
    }
  }));

  if (finalized > 0) deps.logger.info(`[QuizSubmitBuffer.finalizeExpiredAttempts] finalized=${finalized}`);
}
