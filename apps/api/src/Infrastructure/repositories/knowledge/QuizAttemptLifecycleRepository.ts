import { eq, and, asc, isNull, inArray, count, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { quizAttempts, attemptAnswers, questions, questionOptions, quizzes } from "../../db/schema";
import { QuizAttempt } from "../../../Domain/models/QuizAttempt";
import type { AttemptQuestionDto, SubmitAnswerDto } from "../../../Domain/dto/knowledge/QuizDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { rowToAttempt } from "./quizAttemptHelpers";
import { getValkeyClient } from "../../cache/valkeyClient";
import { cacheKey } from "../../../shared/cacheKey";
import {
  readBufferedSubmission,
  getBufferedAttemptCount,
  isSubmissionCommitted,
  pendingSubmitKey,
} from "../../cache/quizSubmitBuffer";

// Attempt questions are fixed at creation time — safe to cache until submit/expire.
const ATTEMPT_QUESTIONS_TTL_S = 24 * 3600;
// Draft TTL: max quiz duration (4h) + 1h buffer so late submissions still find the draft.
const DRAFT_TTL_S = 5 * 3600;
// Meta TTL is set dynamically per attempt: durationMinutes + 2h, or 24h for open-ended quizzes.
const ATTEMPT_META_TTL_DEFAULT_S = 24 * 3600;

const attemptQuestionsKey = (attemptId: number) => cacheKey("attempt", attemptId, "questions");
// studentId is part of the key so that one student cannot overwrite another student's draft.
const attemptDraftKey     = (attemptId: number, studentId: number) => cacheKey("attempt", attemptId, "draft", studentId);
const attemptMetaKey      = (attemptId: number) => cacheKey("attempt", attemptId, "meta");

interface AttemptMeta {
  studentId:     number;
  quizId:        number;
  questionOrder: number[];
  optionOrders:  Record<number, number[]>;
  startedAt:     string; // ISO
}

function metaToAttempt(meta: AttemptMeta, attemptId: number): QuizAttempt {
  const a = new QuizAttempt();
  a.id            = attemptId;
  a.student_id    = meta.studentId;
  a.quiz_id       = meta.quizId;
  a.questionOrder = meta.questionOrder;
  a.optionOrders  = meta.optionOrders;
  a.startedAt     = new Date(meta.startedAt);
  a.submittedAt   = null;
  a.score         = null;
  a.maxScore      = null;
  a.draftAnswers  = {};
  return a;
}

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

  async autoSubmitExpiredAttempts(quizId: number, studentId: number): Promise<Result<void>> {
    try {
      const now = new Date();
      // Find expired, unsubmitted attempt IDs first so we can exclude any that are already
      // sitting in the Valkey write-buffer (real score pending flush). Overwriting a buffered
      // submission with score=0 would permanently lose the student's real score.
      const candidateRows = await this.db.execute(sql`
        SELECT qa.id
        FROM ${quizAttempts} AS qa
        JOIN ${quizzes} AS qz ON qz.id = qa.quiz_id
        WHERE
          qa.quiz_id = ${quizId}
          AND qa.student_id = ${studentId}
          AND qa."submittedAt" IS NULL
          AND qz."durationMinutes" IS NOT NULL
          AND qa."startedAt" + qz."durationMinutes" * interval '1 minute' <= ${now}
      `);

      const candidates = (candidateRows.rows as Array<{ id: number }>).map(r => Number(r.id));
      if (candidates.length === 0) return Ok(undefined);

      // Filter out any attempt that has a pending buffer submission in Valkey.
      const valkey = getValkeyClient();
      const pendingChecks = await Promise.all(
        candidates.map(id => valkey.exists(pendingSubmitKey(id)).catch(() => 0)),
      );
      const toUpdate = candidates.filter((_, i) => pendingChecks[i] === 0);
      if (toUpdate.length === 0) return Ok(undefined);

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
        WHERE
          qa.id = ANY(${toUpdate}::int[])
          AND qa."submittedAt" IS NULL
      `);
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[QuizAttemptLifecycleRepository.autoSubmitExpiredAttempts]", err);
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
      const isDuplicateKey = (e: unknown): boolean => {
        if (typeof e !== "object" || e === null) return false;
        if ("code" in e && (e as { code: string }).code === "23505") return true;
        if ("cause" in e) return isDuplicateKey((e as { cause: unknown }).cause);
        return false;
      };
      if (isDuplicateKey(err)) {
        return Err("Kviz je već aktivan, osvežite stranicu", 409);
      }
      this.logger.error("[QuizAttemptLifecycleRepository.createAttempt]", err);
      return Err("Greška pri pokretanju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttempt(attemptId: number): Promise<Result<QuizAttempt | null>> {
    const valkey = getValkeyClient();

    // 1. Try meta-cache — avoids DB read on the submit hot-path when the attempt was recently
    //    created on the same or another warm instance.
    //    Exception: if the attempt has been committed (flush ran, pending key gone, committed
    //    key set), the meta cache has no score/submittedAt — fall through to DB so callers
    //    always see the real persisted result.
    try {
      const raw = await valkey.get(attemptMetaKey(attemptId));
      if (raw !== null) {
        const meta = JSON.parse(raw) as AttemptMeta;

        // Overlay draft and pending submission in parallel.
        const [draftRaw, pending] = await Promise.all([
          valkey.get(attemptDraftKey(attemptId, meta.studentId)).catch(() => null),
          readBufferedSubmission(attemptId),
        ]);

        if (pending) {
          // Attempt is buffered but not yet flushed — build from meta + overlay.
          const attempt = metaToAttempt(meta, attemptId);
          if (draftRaw) attempt.draftAnswers = JSON.parse(draftRaw) as Record<number, number[]>;
          attempt.submittedAt = new Date(pending.submittedAt);
          attempt.score       = pending.score;
          attempt.maxScore    = pending.maxScore;
          return Ok(attempt);
        }

        // No pending key. Check if the attempt is already committed (flush has run).
        // If committed, the real score lives only in DB — skip meta cache and fall through.
        const committed = await isSubmissionCommitted(attemptId);
        if (!committed) {
          // Attempt is still active (not yet submitted).
          const attempt = metaToAttempt(meta, attemptId);
          if (draftRaw) attempt.draftAnswers = JSON.parse(draftRaw) as Record<number, number[]>;
          return Ok(attempt);
        }
        // committed=true → fall through to DB below
      }
    } catch { /* Valkey unavailable — fall through to DB */ }

    // 2. DB fallback
    try {
      const rows = await this.db.select().from(quizAttempts).where(eq(quizAttempts.id, attemptId)).limit(1);
      if (!rows[0]) return Ok(null);
      const attempt = rowToAttempt(rows[0]);

      // Overlay pending submission even on DB path (Valkey may still be available).
      try {
        const [draftRaw, pending] = await Promise.all([
          valkey.get(attemptDraftKey(attemptId, attempt.student_id)).catch(() => null),
          readBufferedSubmission(attemptId),
        ]);
        if (draftRaw !== null) attempt.draftAnswers = JSON.parse(draftRaw) as Record<number, number[]>;
        if (pending) {
          attempt.submittedAt = new Date(pending.submittedAt);
          attempt.score       = pending.score;
          attempt.maxScore    = pending.maxScore;
        }
      } catch { /* non-fatal */ }

      return Ok(attempt);
    } catch (err) {
      this.logger.error("[QuizAttemptLifecycleRepository.findAttempt]", err);
      return Err("Greška pri učitavanju pokušaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttemptQuestions(attemptId: number): Promise<Result<AttemptQuestionDto[]>> {
    try {
      const valkey = getValkeyClient();
      // Hot path: attempt questions are immutable after creation — serve from Valkey.
      try {
        const cached = await valkey.get(attemptQuestionsKey(attemptId));
        if (cached !== null) return Ok(JSON.parse(cached) as AttemptQuestionDto[]);
      } catch { /* Valkey miss — fall through to DB */ }

      const [attempt] = await this.db.select().from(quizAttempts).where(eq(quizAttempts.id, attemptId)).limit(1);
      if (!attempt) return Err("Pokušaj nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      const questionOrder = (attempt.questionOrder as number[]) ?? [];
      const optionOrders  = (attempt.optionOrders  as Record<number, number[]>) ?? {};
      if (questionOrder.length === 0) return Ok([]);

      const [qRows, optRows] = await Promise.all([
        this.db.select().from(questions).where(inArray(questions.id, questionOrder)).orderBy(asc(questions.position)),
        this.db.select().from(questionOptions).where(inArray(questionOptions.question_id, questionOrder)).orderBy(asc(questionOptions.position)),
      ]);

      const qMap = new Map(qRows.map(q => [q.id, q]));
      const optsByQ = new Map<number, typeof optRows>();
      for (const o of optRows) {
        const list = optsByQ.get(o.question_id) ?? [];
        list.push(o);
        optsByQ.set(o.question_id, list);
      }

      const dto = questionOrder.flatMap(id => {
        const q = qMap.get(id);
        if (!q) return [];
        const opts = optsByQ.get(id) ?? [];
        const optOrder = optionOrders[id] ?? [];
        const orderedOpts = optOrder.length > 0
          ? optOrder.map(oid => opts.find(o => o.id === oid)).filter(Boolean) as typeof opts
          : opts;

        return [{
          id:      q.id,
          text:    q.text,
          type:    q.type as "single" | "multiple" | "truefalse",
          points:  q.points,
          options: orderedOpts.map(o => ({ id: o.id, text: o.text, position: o.position })),
        }] satisfies AttemptQuestionDto[];
      });

      // Best-effort cache — miss is non-fatal.
      valkey.setex(attemptQuestionsKey(attemptId), ATTEMPT_QUESTIONS_TTL_S, JSON.stringify(dto)).catch(() => {});

      return Ok(dto);
    } catch (err) {
      this.logger.error("[QuizAttemptLifecycleRepository.findAttemptQuestions]", err);
      return Err("Greška pri učitavanju pitanja za pokušaj", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>> {
    // Write draft to Valkey only — avoids a DB write on every auto-save tick.
    // The draft is flushed to DB (or superseded) when the attempt is submitted.
    // studentId ownership is enforced by the service layer before this call.
    try {
      await getValkeyClient().setex(
        attemptDraftKey(attemptId, studentId),
        DRAFT_TTL_S,
        JSON.stringify(answers),
      );
      return Ok(undefined);
    } catch {
      // Valkey unavailable — fall back to DB so the student doesn't lose work.
      try {
        const result = await this.db
          .update(quizAttempts)
          .set({ draftAnswers: answers as unknown as typeof quizAttempts.$inferInsert["draftAnswers"] })
          .where(and(eq(quizAttempts.id, attemptId), eq(quizAttempts.student_id, studentId), isNull(quizAttempts.submittedAt)));
        if ((result.rowCount ?? 0) === 0)
          return Err("Pokušaj nije pronađen ili je već predat", StatusByCode[ErrorCode.FORBIDDEN]);
        return Ok(undefined);
      } catch (dbErr) {
        this.logger.error("[QuizAttemptLifecycleRepository.saveDraft]", dbErr);
        return Err("Greška pri čuvanju nacrta", StatusByCode[ErrorCode.INTERNAL]);
      }
    }
  }

  async submitAttempt(attemptId: number, studentId: number, score: number, maxScore: number, answers: SubmitAnswerDto[]): Promise<Result<void>> {
    try {
      const submittedAt = new Date();
      const updateResult = await this.db.transaction(async (tx) => {
        const updated = await tx
          .update(quizAttempts)
          .set({ submittedAt, score, maxScore })
          .where(and(
            eq(quizAttempts.id, attemptId),
            eq(quizAttempts.student_id, studentId),
            isNull(quizAttempts.submittedAt),
          ))
          .returning({ id: quizAttempts.id });
        if (updated.length === 0) return false;

        if (answers.length > 0) {
          await tx.insert(attemptAnswers).values(
            answers.map(a => ({
              attempt_id:      attemptId,
              question_id:     a.questionId,
              selectedOptions: a.selectedOptions as unknown as typeof attemptAnswers.$inferInsert["selectedOptions"],
            }))
          ).onConflictDoNothing();
        }
        return true;
      });
      if (!updateResult) {
        return Err("Pokušaj nije pronađen ili je već predat", StatusByCode[ErrorCode.VALIDATION]);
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
