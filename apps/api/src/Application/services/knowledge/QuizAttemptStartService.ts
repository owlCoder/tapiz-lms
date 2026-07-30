import { Ok, resultErrorMessage, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type { IQuizTeamWindowRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizTeamWindowRepository";
import { isWithinWindow } from "./QuizAvailabilityService";
import type { AttemptQuestionDto, QuizAttemptStartDto, QuizDetailDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { QuestionDetailDto } from "../../../Domain/dto/knowledge/QuestionBankDto";
import type { AttemptFocusEvent, AttemptFocusEventKind } from "../../../Domain/dto/knowledge/AttemptFocusEvent";
import type { QuizAttempt } from "../../../Domain/models/QuizAttempt";
import { shuffle } from "./quizScoringHelper";
import { cacheWithFallback } from "../../../Infrastructure/cache/cacheWithFallback";
import { QUIZ_CACHE_TTL_S, quizDetailKey, quizQuestionsKey } from "../../../Infrastructure/cache/quizCacheKeys";
import { bufferSubmission, isSubmissionCommitted } from "../../../Infrastructure/cache/quizSubmitBuffer";
import { getAppLogger } from "../../../Infrastructure/logging/appLogger";
import {
  buildDraftSubmitDto,
  getAttemptExpiryDate,
  getAttemptOrder,
  hasAttemptExpired,
  scoreAttemptQuestions,
} from "./quizAttemptHelpers";

/**
 * How many focus events one request may write to the STORED LIST (#41).
 *
 * The client batches events between flushes, so a burst is legitimate; this only bounds how much
 * detail a single call can write. Extra entries are dropped from the list rather than rejected,
 * because failing the whole request would lose the real events to protect against the tail — and
 * the reported COUNT is passed separately, so dropping detail never costs the number itself.
 */
const MAX_FOCUS_EVENTS_PER_REQUEST = 20;

/**
 * How many events are kept on the attempt row.
 *
 * Enough to show a pattern, few enough that the JSONB column cannot grow without bound during a
 * long exam. `focusLossCount` keeps counting past this, so the cap costs detail and never the
 * number itself.
 */
const MAX_FOCUS_EVENTS_STORED = 50;

/** A day, as an upper bound on a plausible away-duration; anything beyond it is a broken clock. */
const MAX_AWAY_MS = 24 * 60 * 60 * 1000;

/**
 * Accepts a client-measured duration only when it is a plausible one.
 *
 * Only the browser can know when focus returned, so this value cannot be derived server-side. It
 * can, however, be checked for sanity: a negative or absurd number is recorded as `null` ("did not
 * come back / unknown") rather than as a figure an assistant might read as measured.
 */
function clampAwayMs(value: number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.min(Math.round(value), MAX_AWAY_MS);
}

export class QuizAttemptStartService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizAttemptRepo: IQuizAttemptRepository,
    private readonly questionRepo: IQuestionRepository,
    /**
     * Per-team availability windows (proposal #52). Optional so unit tests that only exercise
     * attempt mechanics can construct this service without wiring the whole override stack;
     * DI (`buildKnowledgeServices`) always supplies it in production. When absent, resolution
     * falls back to the quiz's global window, which is exactly today's behaviour.
     */
    private readonly windowRepo?: IQuizTeamWindowRepository,
  ) {}

  /**
   * Server-side enforcement of the student's EFFECTIVE window (proposal #52).
   *
   * `quiz.status` is derived from the quiz's GLOBAL window only, so it cannot be the gate once a
   * team can have its own window — a student whose team opens later would pass the global check.
   * This runs in addition to that check, never instead of it, and the precedence rule it applies
   * is the one documented on `QuizAvailabilityService`: an override replaces the global window
   * wholesale for its team; everyone else keeps the global window.
   *
   * Enforced here, in the service, rather than in the route or the client — a student calling
   * `POST /knowledge/quizzes/:id/start` directly hits exactly this path.
   */
  private async assertWithinEffectiveWindow(
    quiz: QuizDetailDto,
    quizId: number,
    studentId: number,
  ): Promise<Result<void>> {
    const now = new Date();

    // Enforce the global window when no team override *can exist* — i.e. the override stack is not
    // wired at all (unit tests), or the lookup succeeded and returned no row. The fallback re-checks
    // the bounds itself rather than trusting `quiz.status`, so it cannot hand out access the global
    // window would deny.
    const globalOnly = (): Result<void> => {
      if (!isWithinWindow(quiz.opensAt, quiz.closesAt, now)) {
        return quiz.opensAt && now < quiz.opensAt
          ? ErrCode(MessageCode.QUIZ_NOT_AVAILABLE)
          : ErrCode(MessageCode.QUIZ_CLOSED);
      }
      return Ok(undefined);
    };

    if (!this.windowRepo) return globalOnly();

    const override = await this.windowRepo.findForStudent(quizId, studentId);
    // A FAILED lookup is not the same as "no override". Because an override REPLACES the global
    // window, it can be stricter *or* shifted — a team window of 14–16 against a global 08–10 means
    // 09:00 is inside the global window and outside the effective one. Falling back to `globalOnly()`
    // here would therefore fail OPEN for exactly the students the feature exists to gate, handing
    // out access on a DB blip. With the window unknowable, the only safe answer is to refuse.
    if (!override.ok) return ErrCode(MessageCode.QUIZ_NOT_AVAILABLE);

    if (override.value) {
      // Rule 1: the team override replaces BOTH bounds. The global window is not consulted.
      if (!isWithinWindow(override.value.opensAt, override.value.closesAt, now)) {
        return override.value.opensAt && now < override.value.opensAt
          ? ErrCode(MessageCode.QUIZ_NOT_AVAILABLE)
          : ErrCode(MessageCode.QUIZ_CLOSED);
      }
      return Ok(undefined);
    }

    // Rules 2/3: the student is in no team, or their team has no override row.
    return globalOnly();
  }

  private static readonly DEFAULT_BANK_DRAW_COUNT = 10;

  // Bank-mode quizzes draw fresh from the bank (optionally tag-filtered) instead of a fixed
  // pre-selected pool. Never routed through the Valkey questions cache — that cache assumes
  // one frozen question set per quiz, which would freeze the first draw for every student.
  private async drawBankQuestions(quiz: QuizDetailDto): Promise<Result<QuestionDetailDto[]>> {
    const count = quiz.drawCount ?? QuizAttemptStartService.DEFAULT_BANK_DRAW_COUNT;
    const drawResult = await this.questionRepo.drawByBankAndTags(quiz.drawBankId!, quiz.drawTagIds ?? [], count);
    if (!drawResult.ok) return drawResult;
    const ids = drawResult.value.map((q) => q.id);
    return this.questionRepo.findQuestionsByIds(ids);
  }

  async loadQuiz(quizId: number): Promise<Result<QuizDetailDto>> {
    const cachedQuiz = await this.cachedQuiz(quizId);
    if (cachedQuiz) return Ok(cachedQuiz);

    const result = await this.quizReadRepo.findById(quizId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND);
    return Ok(result.value);
  }

  async cachedQuiz(quizId: number): Promise<QuizDetailDto | null> {
    return cacheWithFallback({
      key: quizDetailKey(quizId),
      ttlSeconds: QUIZ_CACHE_TTL_S,
      fetch: () => this.quizReadRepo.findById(quizId).then(r => { if (!r.ok) throw new Error(resultErrorMessage(r.error)); return r.value!; }),
    }).catch(() => null);
  }

  async cachedQuestions(quizId: number): Promise<QuestionDetailDto[] | null> {
    return cacheWithFallback({
      key: quizQuestionsKey(quizId),
      ttlSeconds: QUIZ_CACHE_TTL_S,
      fetch: () => this.quizReadRepo.findQuizQuestionsWithOptions(quizId).then(r => { if (!r.ok) throw new Error(resultErrorMessage(r.error)); return r.value; }),
    }).catch(() => null);
  }

  buildAttemptQuestions(
    questions: QuestionDetailDto[],
    questionOrder: number[],
    optionOrders: Record<number, number[]>,
  ): AttemptQuestionDto[] {
    const questionById = new Map(questions.map((question) => [question.id, question]));

    return questionOrder.flatMap((questionId) => {
      const question = questionById.get(questionId);
      if (!question) return [];

      const optionOrder = optionOrders[questionId] ?? [];
      const options = optionOrder.length > 0
        ? optionOrder
            .map((optionId) => question.options.find((option) => option.id === optionId))
            .filter((option): option is QuestionDetailDto["options"][number] => Boolean(option))
        : question.options;

      return [{
        id: question.id,
        text: question.text,
        type: question.type,
        points: question.points,
        options: options.map((option) => ({ id: option.id, text: option.text, position: option.position })),
      }];
    });
  }

  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>> {
    return this.quizAttemptRepo.saveDraft(attemptId, studentId, answers);
  }

  /**
   * Records that a student left a lockdown-mode attempt (#41).
   *
   * The timestamp is assigned HERE rather than taken from the request. The client already controls
   * whether it reports the event at all, so accepting its clock would add nothing but a way to
   * write misleading history into a record an assistant may later read as evidence — a fabricated
   * `at` could place a departure inside a minute the student was demonstrably present.
   * `awayMs` is client-measured (only the browser knows when focus came back) and is therefore
   * clamped, not trusted: a negative or absurd duration is stored as `null`, which reads as
   * "unknown", instead of as a number that looks measured.
   *
   * Ownership, and the attempt still being open, are enforced in the repository's WHERE clause.
   *
   * The COUNT and the STORED LIST are deliberately decoupled. The list is capped so the JSONB
   * column cannot grow without bound, but the count is what an assistant reads as evidence about a
   * specific student, so it must reflect every departure the client actually reported. Deriving the
   * increment from the post-cap array (as this once did) made a 50-event batch land as 20 — an
   * undercount, which is the wrong direction to fail when the number is read as evidence.
   */
  async recordFocusEvents(
    attemptId: number,
    studentId: number,
    events: Array<{ kind: AttemptFocusEventKind; awayMs?: number | null }>,
  ): Promise<Result<void>> {
    if (events.length === 0) return Ok(undefined);

    const now = Date.now();
    const normalized: AttemptFocusEvent[] = events
      // Keep the NEWEST of an over-long batch, not the oldest. The SQL append caps the row the same
      // way (`ORDER BY idx DESC LIMIT`), and the column documents itself as "most recent events";
      // trimming the head here would have the two caps disagree, so a long burst would store its
      // oldest 20 and then be capped again by recency against events that no longer exist.
      .slice(-MAX_FOCUS_EVENTS_PER_REQUEST)
      .map((event, index) => ({
        // Successive events in one batch would otherwise share a timestamp and lose their order.
        at: new Date(now + index).toISOString(),
        kind: event.kind,
        awayMs: clampAwayMs(event.awayMs),
      }));

    return this.quizAttemptRepo.recordFocusEvents(
      attemptId,
      studentId,
      normalized,
      // The true number reported, independent of how many survived the batch cap above.
      events.length,
      MAX_FOCUS_EVENTS_STORED,
    );
  }

  async startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>> {
    const quizResult = await this.loadQuiz(quizId);
    if (!quizResult.ok) return quizResult;
    const quiz = quizResult.value;

    // Availability gate (proposal #52). `quiz.status` is derived from the GLOBAL window only, so
    // it can no longer be the gate on its own: a team whose window opens later than the global one
    // would show `status === "open"` and slip through, and a team whose window opens EARLIER would
    // be wrongly blocked by `status === "draft"`. Both directions are resolved in one place by
    // `assertWithinEffectiveWindow`, which re-checks the global window itself when the student has
    // no override — so nothing is loosened for students who are not in an overridden team.
    const windowCheck = await this.assertWithinEffectiveWindow(quiz, quizId, studentId);
    if (!windowCheck.ok) return windowCheck;

    const isBankMode = quiz.drawMode === "bank";

    // Count + active lookup + questions in parallel.
    // Questions are loaded eagerly because we need them if the active attempt is expired
    // (to score from draft) — the Valkey cache makes this a cheap read in the common case.
    // Bank-mode quizzes never use the fixed-pool questions cache (see drawBankQuestions).
    const [countResult, activeResult, questionsEager] = await Promise.all([
      this.quizAttemptRepo.countAttempts(quizId, studentId),
      this.quizAttemptRepo.findActiveAttempt(quizId, studentId),
      isBankMode ? Promise.resolve(null) : this.cachedQuestions(quizId),
    ]);
    if (!activeResult.ok) return activeResult;

    // If the active attempt has run past its duration, score it from the student's saved draft
    // and buffer it — same path as a real submission. Falls back to score-0 only if scoring fails
    // or the attempt was already committed by a parallel flush.
    let active = activeResult.value;
    if (active && hasAttemptExpired(active.startedAt, quiz.durationMinutes)) {
        let scoredFromDraft = false;
        try {
          const alreadyDone = await isSubmissionCommitted(active.id);
          if (!alreadyDone) {
            const { questionOrder } = getAttemptOrder(active);
            // Bank-mode has no fixed pool to rescore from — rebuild strictly from this
            // attempt's own snapshotted question ids (same snapshot fixed-mode uses too).
            const questionsForScoring = isBankMode
              ? await this.questionRepo.findQuestionsByIds(questionOrder).then((r) => (r.ok ? r.value : []))
              : questionsEager ?? [];
            const { totalScore, maxScore, answers } = scoreAttemptQuestions(
              quiz,
              questionsForScoring,
              questionOrder,
              buildDraftSubmitDto(active.draftAnswers as Record<number, number[]> | null),
            );
            const counterTtlSeconds = 72 * 3600;
            await bufferSubmission(
              {
                attemptId:     active.id,
                studentId,
                quizId,
                score:         totalScore,
                maxScore,
                answers,
                scoreColumnId: quiz.scoreColumnId ?? null,
                submittedAt:   new Date().toISOString(),
              },
              counterTtlSeconds,
            );
            scoredFromDraft = true;
          }
        } catch {
          getAppLogger().warn("[QuizAttemptStartService.startAttempt] draft scoring failed, falling back to score-0");
        }
        if (!scoredFromDraft) {
          const expireResult = await this.quizAttemptRepo.autoSubmitExpiredAttempt(active.id);
          if (!expireResult.ok) return expireResult;
        }
        active = null;
    }

    // Resume existing active attempt — avoids duplicate key on re-open or double-tap.
    // Build student-safe DTO from cached quiz questions instead of issuing another DB read.
    if (active) {
      const { questionOrder, optionOrders } = getAttemptOrder(active);
      let resumeQuestions: QuestionDetailDto[];
      if (isBankMode) {
        // Bank-mode has no fixed pool — rebuild strictly from this attempt's own snapshotted ids.
        const r = await this.questionRepo.findQuestionsByIds(questionOrder);
        if (!r.ok) return r;
        resumeQuestions = r.value;
      } else if (questionsEager) {
        resumeQuestions = questionsEager;
      } else {
        const r = await this.quizReadRepo.findQuizQuestionsWithOptions(quizId);
        if (!r.ok) return r;
        resumeQuestions = r.value;
      }
      const expiresAt = getAttemptExpiryDate(active.startedAt, quiz.durationMinutes);
      return Ok({
        attemptId: active.id,
        quizId,
        title: quiz.title,
        durationMinutes: quiz.durationMinutes,
        questions: this.buildAttemptQuestions(resumeQuestions, questionOrder, optionOrders),
        startedAt: active.startedAt,
        expiresAt,
        draftAnswers: active.draftAnswers ?? {},
        lockdownMode: quiz.lockdownMode ?? false,
      });
    }

    if (!countResult.ok) return countResult;
    // Practice quizzes are self-study — retries are the point, so the attempt cap doesn't apply.
    if (!quiz.isPractice && countResult.value >= quiz.maxAttempts) return ErrCode(MessageCode.ATTEMPTS_EXHAUSTED);

    let questions: QuestionDetailDto[];
    if (isBankMode) {
      const drawResult = await this.drawBankQuestions(quiz);
      if (!drawResult.ok) return drawResult;
      questions = drawResult.value;
    } else if (questionsEager) {
      questions = questionsEager;
    } else {
      const r = await this.quizReadRepo.findQuizQuestionsWithOptions(quizId);
      if (!r.ok) return r;
      questions = r.value;
    }

    // If drawCount is set, randomly sample that many questions from the pool per attempt.
    // (Bank mode already drew exactly `count` questions from the bank, so the pool is used as-is.)
    const pool = !isBankMode && quiz.drawCount && quiz.drawCount < questions.length
      ? shuffle(questions.map(q => q.id)).slice(0, quiz.drawCount)
      : questions.map(q => q.id);
    const questionOrder = quiz.shuffleQuestions ? shuffle(pool) : pool;
    const optionOrders: Record<number, number[]> = {};
    for (const q of questions) {
      optionOrders[q.id] = quiz.shuffleOptions ? shuffle(q.options.map(o => o.id)) : q.options.map(o => o.id);
    }

    const createResult = await this.quizAttemptRepo.createAttempt(quizId, studentId, questionOrder, optionOrders, quiz.durationMinutes);
    let attempt: QuizAttempt;
    if (!createResult.ok) {
      // Concurrent start (double-tap, React strict mode) — another request won the insert race.
      // Recover by resuming the attempt that was just created.
      if (createResult.statusCode === 409) {
        const raced = await this.quizAttemptRepo.findActiveAttempt(quizId, studentId);
        if (raced.ok && raced.value) { attempt = raced.value; }
        else return createResult;
      } else {
        return createResult;
      }
    } else {
      attempt = createResult.value;
    }

    const finalQuestionOrder = (attempt.questionOrder as number[]) ?? questionOrder;
    const finalOptionOrders = (attempt.optionOrders as Record<number, number[]>) ?? optionOrders;
    const expiresAt = getAttemptExpiryDate(attempt.startedAt, quiz.durationMinutes);

    return Ok({
      attemptId: attempt.id,
      quizId,
      title: quiz.title,
      durationMinutes: quiz.durationMinutes,
      questions: this.buildAttemptQuestions(questions, finalQuestionOrder, finalOptionOrders),
      startedAt: attempt.startedAt,
      expiresAt,
      draftAnswers: attempt.draftAnswers ?? {},
      lockdownMode: quiz.lockdownMode ?? false,
    });
  }
}
