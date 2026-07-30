import { eq, and, asc, isNull, count, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { quizAttempts, questions } from "../../db/schema";
import type { QuizAttempt } from "../../../Domain/models/QuizAttempt";
import type { AttemptQuestionDto, SubmitAnswerDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { AttemptFocusEvent } from "../../../Domain/dto/knowledge/AttemptFocusEvent";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { Ok, Err, type Result, ErrCode } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { rowToAttempt } from "./quizAttemptHelpers";
import { getValkeyClient } from "../../cache/valkeyClient";
import {
  readBufferedSubmission,
  getBufferedAttemptCount,
  pendingSubmitKey,
} from "../../cache/quizSubmitBuffer";
import {
  attemptDraftKey,
  attemptMetaKey,
  attemptQuestionsKey,
  ATTEMPT_META_TTL_DEFAULT_S,
  AttemptMeta,
  DRAFT_TTL_S,
  isDuplicateKeyError,
} from "./quizAttemptLifecycleShared";
import {
  findAttemptQuestionsWithCache,
  findAttemptWithCache,
  appendFocusEvents,
  saveDraftWithFallback,
  submitAttemptTransaction,
} from "./quizAttemptLifecycleHelpers";

export class QuizAttemptLifecycleRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async countAttempts(quizId: number, studentId: number): Promise<Result<number>> {
    try {
      // Run DB count and Valkey buffered count in parallel — no added latency.
      const [dbCountResult, bufferedCount] = await Promise.all([
        this.db
          .select({ total: count() })
          .from(quizAttempts)
          .where(and(eq(quizAttempts.quiz_id, quizId), eq(quizAttempts.student_id, studentId))),
        getBufferedAttemptCount(quizId, studentId),
      ]);
      return Ok(dbCountResult[0].total + bufferedCount);
    } catch (err) {
      this.logger.error("[QuizAttemptLifecycleRepository.countAttempts]", err);
      return Err("Greška pri brojanju pokušaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findActiveAttempt(quizId: number, studentId: number): Promise<Result<QuizAttempt | null>> {
    try {
      const rows = await this.db
        .select()
        .from(quizAttempts)
        .where(and(
          eq(quizAttempts.quiz_id, quizId),
          eq(quizAttempts.student_id, studentId),
          isNull(quizAttempts.submittedAt),
        ))
        .limit(1);
      if (!rows[0]) return Ok(null);
      const attempt = rowToAttempt(rows[0]);

      // A buffered (pending) submission means the attempt is logically submitted even though
      // submittedAt is still NULL in DB (flush hasn't run yet). Treat it as not active so
      // the student cannot resume a submitted attempt.
      const pending = await readBufferedSubmission(attempt.id);
      if (pending) return Ok(null);

      return Ok(attempt);
    } catch (err) {
      this.logger.error("[QuizAttemptLifecycleRepository.findActiveAttempt]", err);
      return Err("Greška pri pretraži aktivnog pokušaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // Auto-submit a single attempt the caller has already determined is expired.
  // The caller (startAttempt) computes expiry in-memory from cached quiz.durationMinutes +
  // active.startedAt, so no pre-SELECT is needed here — this keeps the start hot path lean
  // (avoids an unconditional candidate scan on every quiz open).
  async autoSubmitExpiredAttempt(attemptId: number): Promise<Result<void>> {
    try {
      // Skip if a real submission is already buffered in Valkey (pending flush). Overwriting it
      // with score=0 would permanently lose the student's real score.
      const buffered = await getValkeyClient().exists(pendingSubmitKey(attemptId)).catch(() => 0);
      if (buffered === 1) return Ok(undefined);

      const now = new Date();
      // WHERE submittedAt IS NULL = idempotency guard (concurrent auto-submit / flush is safe).
      await this.db.execute(sql`
        UPDATE ${quizAttempts} AS qa
        SET
          "submittedAt" = ${now},
          score = 0,
          "maxScore" = (
            SELECT COALESCE(SUM(q.points), 0)
            FROM jsonb_array_elements_text(qa."questionOrder") AS elem
            JOIN ${questions} q ON q.id = elem::int
          )
        WHERE qa.id = ${attemptId}
          AND qa."submittedAt" IS NULL
      `);
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuizAttemptLifecycleRepository.autoSubmitExpiredAttempt]", err);
      return Err("Greška pri automatskoj predaji", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createAttempt(
    quizId: number, studentId: number,
    questionOrder: number[], optionOrders: Record<number, number[]>,
    durationMinutes?: number | null,
  ): Promise<Result<QuizAttempt>> {
    try {
      const [row] = await this.db
        .insert(quizAttempts)
        .values({
          quiz_id:       quizId,
          student_id:    studentId,
          questionOrder: questionOrder as unknown as typeof quizAttempts.$inferInsert["questionOrder"],
          optionOrders:  optionOrders  as unknown as typeof quizAttempts.$inferInsert["optionOrders"],
        })
        .returning();

      // Best-effort meta-cache warm-up. Enables 0-DB on submitAttempt hot path.
      const ttlSeconds = durationMinutes
        ? durationMinutes * 60 + 2 * 3600
        : ATTEMPT_META_TTL_DEFAULT_S;
      const meta: AttemptMeta = {
        studentId,
        quizId,
        questionOrder,
        optionOrders,
        startedAt: row.startedAt.toISOString(),
      };
      getValkeyClient().setex(attemptMetaKey(row.id), ttlSeconds, JSON.stringify(meta)).catch(() => {});

      return Ok(rowToAttempt(row));
    } catch (err: unknown) {
      if (isDuplicateKeyError(err)) {
        return ErrCode(MessageCode.QUIZ_ALREADY_ACTIVE);
      }
      this.logger.error("[QuizAttemptLifecycleRepository.createAttempt]", err);
      return Err("Greška pri pokretanju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttempt(attemptId: number): Promise<Result<QuizAttempt | null>> {
    try {
      return Ok(await findAttemptWithCache(this.db, attemptId));
    } catch (err) {
      this.logger.error("[QuizAttemptLifecycleRepository.findAttempt]", err);
      return Err("Greška pri učitavanju pokušaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttemptQuestions(attemptId: number): Promise<Result<AttemptQuestionDto[]>> {
    try {
      const questions = await findAttemptQuestionsWithCache(this.db, attemptId);
      if (questions === null) return ErrCode(MessageCode.ATTEMPT_NOT_FOUND);
      return Ok(questions);
    } catch (err) {
      this.logger.error("[QuizAttemptLifecycleRepository.findAttemptQuestions]", err);
      return Err("Greška pri učitavanju pitanja za pokušaj", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>> {
    try {
      const saved = await saveDraftWithFallback(this.db, attemptId, studentId, answers, DRAFT_TTL_S);
      if (!saved) return ErrCode(MessageCode.ATTEMPT_NOT_FOUND_OR_SUBMITTED);
      return Ok(undefined);
    } catch (dbErr) {
      this.logger.error("[QuizAttemptLifecycleRepository.saveDraft]", dbErr);
      return Err("Greška pri čuvanju nacrta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async recordFocusEvents(attemptId: number, studentId: number, events: AttemptFocusEvent[], countIncrement: number, maxEvents: number): Promise<Result<void>> {
    try {
      const recorded = await appendFocusEvents(this.db, attemptId, studentId, events, countIncrement, maxEvents);
      if (!recorded) return ErrCode(MessageCode.ATTEMPT_NOT_FOUND_OR_SUBMITTED);
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuizAttemptLifecycleRepository.recordFocusEvents]", err);
      return Err("Greška pri beleženju napuštanja pokušaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async submitAttempt(attemptId: number, studentId: number, score: number, maxScore: number, answers: SubmitAnswerDto[]): Promise<Result<void>> {
    try {
      const updateResult = await submitAttemptTransaction(this.db, attemptId, studentId, score, maxScore, answers);
      if (!updateResult) {
        return ErrCode(MessageCode.ATTEMPT_NOT_FOUND_OR_SUBMITTED);
      }

      // Invalidate attempt-questions cache — attempt is now immutable; no more resume calls expected.
      // Draft key is deleted eagerly; cron still nullifies DB draftAnswers as a safety net.
      // Fire-and-forget: submit is already committed.
      getValkeyClient().del(
        attemptQuestionsKey(attemptId),
        attemptDraftKey(attemptId, studentId),
        attemptMetaKey(attemptId),
      ).catch(() => {});

      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuizAttemptLifecycleRepository.submitAttempt]", err);
      return Err("Greška pri predaji kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findStudentAttempts(quizId: number, studentId: number): Promise<Result<QuizAttempt[]>> {
    try {
      const rows = await this.db
        .select()
        .from(quizAttempts)
        .where(and(eq(quizAttempts.quiz_id, quizId), eq(quizAttempts.student_id, studentId)))
        .orderBy(asc(quizAttempts.startedAt));
      return Ok(rows.map(rowToAttempt));
    } catch (err) {
      this.logger.error("[QuizAttemptLifecycleRepository.findStudentAttempts]", err);
      return Err("Greška pri učitavanju pokušaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
