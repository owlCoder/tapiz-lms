import { sql, inArray, eq } from "drizzle-orm";
import type Redis from "ioredis";
import { getValkeyClient } from "./valkeyClient";
import type { Db } from "../db/index";
import type { ILogger } from "../../Domain/ports/ILogger";
import { getAppLogger } from "../logging/appLogger";
import { QUIZ_SUBMIT_FLUSH_INTERVAL_MS } from "../../shared/config";
import type { ScoreCellRepository } from "../repositories/scoresheet/ScoreCellRepository";
import { scoreColumns, scoreSheets } from "../db/schema";
import { ScoreColumn } from "../../Domain/models/ScoreColumn";
import { ScoreSheet } from "../../Domain/models/ScoreSheet";
import {
  pendingSubmitKey,
  committedSubmitKey,
  pendingSubmitsSetKey,
  attemptCounterKey,
  COMMITTED_TTL_S,
  type PendingSubmission,
  bufferSubmission,
  isSubmissionCommitted,
} from "./quizSubmitBuffer";
import { cacheKey } from "../../shared/cacheKey";
import { withTimeout } from "../../shared/withTimeout";
import { markFlushRun } from "./flushHeartbeat";
import { scoreSubmission } from "../../Application/services/knowledge/quizScoringHelper";
import { quizQuestionsKey } from "./quizCacheKeys";

let flushDb: Db | null = null;
let flushLogger: ILogger | null = null;
let flushScoreCellRepo: ScoreCellRepository | null = null;

function logger(): ILogger {
  return flushLogger ?? getAppLogger();
}

function getDbOrThrow(): Db {
  if (!flushDb) throw new Error("Quiz submit buffer is not configured");
  return flushDb;
}

export interface QuizSubmitFlushDeps {
  db: Db;
  logger: ILogger;
  scoreCellRepo: ScoreCellRepository;
}

export function configureQuizSubmitBuffer(deps: QuizSubmitFlushDeps): void {
  flushDb = deps.db;
  flushLogger = deps.logger;
  flushScoreCellRepo = deps.scoreCellRepo;
}

// Global lock prevents concurrent flushes (parallel cron beats, warm instance worker + cron).
// TTL 60s: auto-expires if process dies mid-flush; next flush resumes after at most 60s.
const flushLockKey = () => cacheKey("quiz", "submit", "flush", "lock");
const FLUSH_LOCK_TTL_S = 60;

// waitForInFlight: when another flush already holds the lock, wait briefly for it to finish
// instead of returning immediately. Used by on-demand callers (assistant opening results) that
// must read fresh data right after — otherwise they could read a half-written flush. Background
// triggers (cron/worker) pass false so they never block.
export async function flushQuizSubmissions(
  waitForInFlight = false,
): Promise<{ flushed: number; skipped: number }> {
  const valkey = getValkeyClient();

  const lockAcquired = await valkey.set(flushLockKey(), "1", "EX", FLUSH_LOCK_TTL_S, "NX");
  if (!lockAcquired) {
    if (!waitForInFlight) return { flushed: 0, skipped: 0 };
    // Poll up to ~3s for the in-flight flush to release the lock, then return so the caller
    // reads after it has committed. If it outlives the wait, the read is at worst slightly stale.
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 100));
      const held = await valkey.exists(flushLockKey()).catch(() => 1);
      if (held === 0) break;
    }
    return { flushed: 0, skipped: 0 };
  }

  try {
    await finalizeExpiredAttempts();
    const result = await _doFlush(valkey);
    // Heartbeat: flush completed — monitored via /health to detect a broken cron.
    await markFlushRun("quiz-submit");
    return result;
  } finally {
    await valkey.del(flushLockKey()).catch(() => {});
  }
}

// Batch size for processing expired attempts per flush cycle.
const FINALIZE_BATCH_SIZE = 200;

// Draft TTL mirror from QuizAttemptLifecycleRepository — key must match exactly.
const ATTEMPT_DRAFT_KEY = (attemptId: number, studentId: number) =>
  cacheKey("attempt", attemptId, "draft", studentId);

// Find attempts whose time limit or quiz closing time has passed but were never submitted
// (student closed the tab without clicking "Submit"). Score them from their saved draft and
// buffer the result so the normal _doFlush writes them to DB and score sheets.
async function finalizeExpiredAttempts(): Promise<void> {
  const db = getDbOrThrow();
  const valkey = getValkeyClient();

  // Fetch unsubmitted attempts that have definitively expired, with their quiz metadata.
  // A quiz is expired if:
  //   - durationMinutes is set and startedAt + durationMinutes < now, OR
  //   - closesAt is set and closesAt < now
  // Batch-limited to avoid blocking the flush for too long.
  const expiredRows = await db.execute(sql`
    SELECT
      qa.id              AS attempt_id,
      qa.student_id,
      qa.quiz_id,
      qa."questionOrder" AS question_order,
      qa."draftAnswers"  AS draft_answers,
      q."durationMinutes" AS duration_minutes,
      q."closesAt"       AS closes_at,
      q."penaltyPercent" AS penalty_percent,
      q."scoreColumnId"  AS score_column_id,
      qa."startedAt"     AS started_at
    FROM quiz_attempts qa
    JOIN quizzes q ON q.id = qa.quiz_id
    WHERE qa."submittedAt" IS NULL
      AND (
        (q."durationMinutes" IS NOT NULL AND qa."startedAt" + q."durationMinutes" * interval '1 minute' < now())
        OR
        (q."closesAt" IS NOT NULL AND q."closesAt" < now())
      )
    LIMIT ${FINALIZE_BATCH_SIZE}
  `);

  if (expiredRows.rows.length === 0) return;

  type ExpiredRow = {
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

  const rows = expiredRows.rows as ExpiredRow[];

  // Group by quiz_id — fetch quiz questions once per quiz, not per attempt.
  const quizIds = [...new Set(rows.map(r => r.quiz_id))];
  const questionsByQuiz = new Map<number, { id: number; type: string; points: number; options: { id: number; is_correct: boolean }[] }[]>();

  await Promise.all(quizIds.map(async (quizId) => {
    try {
      // Try Valkey cache first (same TTL/key as the live path).
      const cached = await valkey.get(quizQuestionsKey(quizId)).catch(() => null);
      if (cached) {
        questionsByQuiz.set(quizId, JSON.parse(cached));
        return;
      }
      // Fall back to DB — join questions + options.
      const qRows = await db.execute(sql`
        SELECT q.id, q.type, q.points,
               COALESCE(
                 json_agg(json_build_object('id', qo.id, 'is_correct', qo."isCorrect") ORDER BY qo.position),
                 '[]'::json
               ) AS options
        FROM quiz_questions qq
        JOIN questions q ON q.id = qq.question_id
        LEFT JOIN question_options qo ON qo.question_id = q.id
        WHERE qq.quiz_id = ${quizId}
        GROUP BY q.id, q.type, q.points
      `);
      questionsByQuiz.set(quizId, qRows.rows as typeof questionsByQuiz extends Map<number, infer V> ? V : never);
    } catch {
      // If questions can't be fetched, attempts for this quiz will score 0 (empty answers).
      questionsByQuiz.set(quizId, []);
    }
  }));

  // Score each expired attempt and enqueue it into the submit buffer.
  const counterTtlSeconds = 72 * 3600;
  let finalized = 0;

  await Promise.all(rows.map(async (row) => {
    try {
      // Skip if a real buffered or committed submission already exists — don't overwrite.
      if (await isSubmissionCommitted(row.attempt_id)) return;
      const buffered = await valkey.exists(
        cacheKey("quiz", "submit", "pending", row.attempt_id),
      ).catch(() => 0);
      if (buffered === 1) return;

      const allQuestions = questionsByQuiz.get(row.quiz_id) ?? [];
      const drawnIds = new Set(row.question_order);
      const drawnQuestions = allQuestions.filter(q => drawnIds.has(q.id));

      // Build answers from Valkey draft → DB draftAnswers → empty.
      let draftRecord: Record<number, number[]> = {};
      const draftRaw = await valkey.get(ATTEMPT_DRAFT_KEY(row.attempt_id, row.student_id)).catch(() => null);
      if (draftRaw) {
        try { draftRecord = JSON.parse(draftRaw); } catch { /* ignore */ }
      } else if (row.draft_answers) {
        draftRecord = row.draft_answers as Record<number, number[]>;
      }

      const draftDto = {
        answers: Object.entries(draftRecord).map(([qId, opts]) => ({
          questionId: Number(qId),
          selectedOptions: Array.isArray(opts) ? opts : [],
        })),
      };

      const penaltyFactor = row.penalty_percent != null ? row.penalty_percent / 100 : 0;
      const { totalScore, maxScore, answers } = scoreSubmission(drawnQuestions, draftDto, penaltyFactor);

      await bufferSubmission(
        {
          attemptId:    row.attempt_id,
          studentId:    row.student_id,
          quizId:       row.quiz_id,
          score:        totalScore,
          maxScore,
          answers,
          scoreColumnId: row.score_column_id ?? null,
          submittedAt:  new Date().toISOString(),
        },
        counterTtlSeconds,
      );
      finalized++;
    } catch (err) {
      logger().error(`[QuizSubmitBuffer.finalizeExpiredAttempts] attemptId=${row.attempt_id}`, err);
    }
  }));

  if (finalized > 0) logger().info(`[QuizSubmitBuffer.finalizeExpiredAttempts] finalized=${finalized}`);
}

async function _doFlush(valkey: Redis): Promise<{ flushed: number; skipped: number }> {
  // SMEMBERS returns the full pending key strings (not just IDs)
  const keys = await valkey.smembers(pendingSubmitsSetKey());
  if (keys.length === 0) return { flushed: 0, skipped: 0 };

  const rawValues = await valkey.mget(...keys);
  const entries: PendingSubmission[] = rawValues
    .filter((v): v is string => v !== null)
    .map((v) => JSON.parse(v) as PendingSubmission);

  if (entries.length === 0) {
    // Keys expired between SMEMBERS and MGET — clean up the set.
    await valkey.del(pendingSubmitsSetKey()).catch(() => {});
    return { flushed: 0, skipped: 0 };
  }

  const db = getDbOrThrow();

  // Step A: Bulk UPDATE quiz_attempts.
  // WHERE submittedAt IS NULL = idempotency guard; already-flushed rows are silently skipped.
  await db.execute(sql`
    UPDATE quiz_attempts AS qa
    SET
      "submittedAt"  = v.submitted_at::timestamptz,
      score          = v.score::double precision,
      "maxScore"     = v.max_score::double precision,
      "draftAnswers" = NULL
    FROM jsonb_to_recordset(${JSON.stringify(entries.map(e => ({
      attempt_id:   e.attemptId,
      submitted_at: e.submittedAt,
      score:        e.score,
      max_score:    e.maxScore,
    })))}::jsonb) AS v(attempt_id int, submitted_at text, score double precision, max_score double precision)
    WHERE qa.id = v.attempt_id
      AND qa."submittedAt" IS NULL
  `);

  // Step B: Bulk INSERT attempt_answers.
  // Flatten all answers from all entries into one recordset.
  // ON CONFLICT DO NOTHING = idempotency; safe to re-run if process died after A but before B.
  const allAnswers = entries.flatMap(e =>
    e.answers.map(a => ({
      attempt_id:       e.attemptId,
      question_id:      a.questionId,
      selected_options: a.selectedOptions,
    }))
  );

  if (allAnswers.length > 0) {
    await db.execute(sql`
      INSERT INTO attempt_answers (attempt_id, question_id, "selectedOptions")
      SELECT v.attempt_id::int, v.question_id::int, v.selected_options::jsonb
      FROM jsonb_to_recordset(${JSON.stringify(allAnswers)}::jsonb)
        AS v(attempt_id int, question_id int, selected_options jsonb)
      ON CONFLICT DO NOTHING
    `);
  }

  // Step C: Score cells — batch per unique scoreColumnId to minimize DB round-trips.
  await _flushScoreCells(entries);

  // Step D: Valkey cleanup — only after DB confirmed.
  // Read-then-confirm: pending keys stay until this point so a crashed flush can re-run safely.
  // SREM only the keys we fetched (not DEL the whole set) so concurrent SADDs during this
  // flush window are not orphaned. Also delete the attempt counter so countAttempts doesn't
  // double-count the now-committed DB row.
  const pipeline = valkey.pipeline();
  const pendingKeys = entries.map(e => pendingSubmitKey(e.attemptId));
  pipeline.srem(pendingSubmitsSetKey(), ...pendingKeys);
  for (const entry of entries) {
    pipeline.del(pendingSubmitKey(entry.attemptId));
    pipeline.del(attemptCounterKey(entry.quizId, entry.studentId));
    pipeline.set(committedSubmitKey(entry.attemptId), "1", "EX", COMMITTED_TTL_S);
  }
  await pipeline.exec();

  const flushed = entries.length;
  logger().info(`QuizSubmitBuffer flush: flushed=${flushed}`);
  return { flushed, skipped: keys.length - rawValues.filter(v => v !== null).length };
}

async function _flushScoreCells(entries: PendingSubmission[]): Promise<void> {
  if (!flushScoreCellRepo) return;

  // Group entries by scoreColumnId (skip nulls)
  const byColumn = new Map<number, PendingSubmission[]>();
  for (const e of entries) {
    if (e.scoreColumnId === null) continue;
    const group = byColumn.get(e.scoreColumnId) ?? [];
    group.push(e);
    byColumn.set(e.scoreColumnId, group);
  }
  if (byColumn.size === 0) return;

  // Batch-fetch all needed columns in one query instead of N sequential round-trips.
  const columnIds = [...byColumn.keys()];
  const db = getDbOrThrow();
  const colRows = await db
    .select({ col: scoreColumns, sheet: scoreSheets })
    .from(scoreColumns)
    .leftJoin(scoreSheets, eq(scoreColumns.sheet_id, scoreSheets.id))
    .where(inArray(scoreColumns.id, columnIds));

  const colMap = new Map<number, { column: ScoreColumn; sheetId: number }>();
  for (const r of colRows) {
    if (!r.sheet) continue;
    const col = Object.assign(new ScoreColumn(), r.col);
    col.sheet = Object.assign(new ScoreSheet(), r.sheet);
    colMap.set(r.col.id, { column: col, sheetId: r.sheet.id });
  }

  for (const [columnId, group] of byColumn) {
    const colMeta = colMap.get(columnId);
    if (!colMeta) {
      // The quiz points at a scoreColumnId that no longer exists (deleted column) or whose
      // sheet row is missing. Nothing to write — log so this isn't a silent black hole.
      logger().warn(`[QuizSubmitBuffer._flushScoreCells] columnId=${columnId} has no column/sheet; skipping ${group.length} score(s)`);
      continue;
    }
    await writeScoreCellsForColumn(
      colMeta.sheetId,
      columnId,
      group.map(e => ({ studentId: e.studentId, score: e.score })),
    ).catch(err => logger().error(`[QuizSubmitBuffer._flushScoreCells] columnId=${columnId}`, err));
  }

  // Diagnostic: surface submissions that can never reach a sheet because the quiz has no
  // scoreColumnId set. This is the most likely cause of "in quiz results but not in the sheet".
  const withoutColumn = entries.filter(e => e.scoreColumnId === null).length;
  if (withoutColumn > 0)
    logger().warn(`[QuizSubmitBuffer._flushScoreCells] ${withoutColumn} submission(s) have no scoreColumnId — quiz not linked to a sheet column`);
}

// Ensures a score_rows row exists for each student, then bulk-upserts their scores into one
// column. Shared by the live flush and the on-demand backfill. Auto-creates missing rows so a
// student who submitted but was never imported into the sheet still gets their grade.
async function writeScoreCellsForColumn(
  sheetId: number,
  columnId: number,
  scores: Array<{ studentId: number; score: number }>,
): Promise<{ written: number; rowsResolved: number; reason?: string }> {
  if (!flushScoreCellRepo) return { written: 0, rowsResolved: 0, reason: "flush not configured (scoreCellRepo missing)" };
  if (scores.length === 0) return { written: 0, rowsResolved: 0 };
  const db = getDbOrThrow();
  const studentIds = scores.map(s => s.studentId);
  // Build a real ARRAY[...]::int[] literal. Passing a JS array straight into `= ANY(${arr}::int[])`
  // makes Drizzle expand it to a tuple ($1,$2,...) which Postgres can't cast to int[].
  const studentIdArray = sql`ARRAY[${sql.join(studentIds.map(id => sql`${id}`), sql`, `)}]::int[]`;

  // INSERT ... SELECT from students, skipping any that already have a row on this sheet.
  await db.execute(sql`
    INSERT INTO score_rows (sheet_id, "studentId", "studentName", "indexNumber", position)
    SELECT ${sheetId}, s.id,
           s."firstName" || ' ' || s."lastName",
           s."indexNumber"::text,
           COALESCE((SELECT MAX(position) FROM score_rows WHERE sheet_id = ${sheetId}), -1)
             + ROW_NUMBER() OVER (ORDER BY s.id)
    FROM students s
    WHERE s.id = ANY(${studentIdArray})
      AND NOT EXISTS (
        SELECT 1 FROM score_rows r
        WHERE r.sheet_id = ${sheetId} AND r."studentId" = s.id
      )
  `);

  const rowsResult = await db.execute(sql`
    SELECT id AS row_id, "studentId" AS student_id
    FROM score_rows
    WHERE sheet_id = ${sheetId}
      AND "studentId" = ANY(${studentIdArray})
  `);

  const rowMap = new Map<number, number>();
  for (const r of rowsResult.rows as Array<{ row_id: number; student_id: number }>) {
    rowMap.set(Number(r.student_id), Number(r.row_id));
  }

  const cells = scores
    .map(s => ({ rowId: rowMap.get(s.studentId), columnId, score: s.score }))
    .filter((c): c is { rowId: number; columnId: number; score: number } => c.rowId !== undefined);

  const missing = scores.length - cells.length;
  if (missing > 0)
    logger().warn(`[QuizSubmitBuffer.writeScoreCellsForColumn] columnId=${columnId} sheetId=${sheetId}: ${missing} score(s) had no resolvable student row`);

  if (cells.length === 0)
    return { written: 0, rowsResolved: 0, reason: "no student rows resolved/created on the sheet" };

  const upsertResult = await flushScoreCellRepo.upsertCells(
    cells.map(c => ({ rowId: c.rowId, columnId: c.columnId, value: String(c.score) })),
  );
  if (!upsertResult.ok) {
    logger().error(`[QuizSubmitBuffer.writeScoreCellsForColumn] upsertCells failed columnId=${columnId} sheetId=${sheetId}: ${upsertResult.error}`);
    return { written: 0, rowsResolved: cells.length, reason: `upsertCells failed: ${upsertResult.error}` };
  }
  return { written: cells.length, rowsResolved: cells.length };
}

export interface BackfillResult {
  written: number;
  quizId: number;
  columnId: number | null;
  sheetId: number | null;
  submittedAttempts: number;
  rowsResolved: number;
  reason?: string;
}

// On-demand backfill: re-syncs score cells for ONE quiz directly from its already-submitted DB
// attempts (not the buffer). Use to recover submissions that flushed before the score-cell write
// was correct, or students added to the sheet after submitting. Idempotent. Returns a diagnostic
// object so callers can see exactly why nothing was written.
export async function backfillScoreCellsForQuiz(quizId: number): Promise<BackfillResult> {
  const db = getDbOrThrow();
  const base: BackfillResult = {
    written: 0, quizId, columnId: null, sheetId: null, submittedAttempts: 0, rowsResolved: 0,
  };

  // The quiz's linked score column (if any).
  const quizRows = await db.execute(sql`
    SELECT "scoreColumnId" AS column_id FROM quizzes WHERE id = ${quizId}
  `);
  const columnId = (quizRows.rows[0] as { column_id: number | null } | undefined)?.column_id ?? null;
  base.columnId = columnId;
  if (columnId === null) {
    base.reason = "quiz has no scoreColumnId (not linked to a sheet column)";
    logger().warn(`[QuizSubmitBuffer.backfill] quizId=${quizId} ${base.reason}`);
    return base;
  }

  // Resolve the column's sheet.
  const colRows = await db
    .select({ sheetId: scoreColumns.sheet_id })
    .from(scoreColumns)
    .where(eq(scoreColumns.id, columnId))
    .limit(1);
  const sheetId = colRows[0]?.sheetId ?? null;
  base.sheetId = sheetId;
  if (!sheetId) {
    base.reason = `scoreColumnId=${columnId} does not exist (deleted column?)`;
    logger().warn(`[QuizSubmitBuffer.backfill] quizId=${quizId} ${base.reason}`);
    return base;
  }

  // All submitted attempts for the quiz (latest score per student via the highest submittedAt).
  const subRows = await db.execute(sql`
    SELECT DISTINCT ON (student_id) student_id, score
    FROM quiz_attempts
    WHERE quiz_id = ${quizId} AND "submittedAt" IS NOT NULL
    ORDER BY student_id, "submittedAt" DESC
  `);
  const scores = (subRows.rows as Array<{ student_id: number; score: number | null }>)
    .map(r => ({ studentId: Number(r.student_id), score: Number(r.score ?? 0) }));
  base.submittedAttempts = scores.length;
  if (scores.length === 0) {
    base.reason = "no submitted attempts in DB for this quiz";
    return base;
  }

  const result = await writeScoreCellsForColumn(sheetId, columnId, scores);
  base.written = result.written;
  base.rowsResolved = result.rowsResolved;
  if (result.written === 0) base.reason = result.reason;
  logger().info(`[QuizSubmitBuffer.backfill] quizId=${quizId} sheetId=${sheetId} columnId=${columnId} attempts=${scores.length} written=${result.written}`);
  return base;
}

let flushTimer: ReturnType<typeof setInterval> | null = null;
let flushRunning = false;

// Best-effort worker for warm Vercel instances.
// External cron (cron-job.org / GitHub Actions) is the authoritative flush trigger.
export function startQuizSubmitFlushWorker(): void {
  if (flushTimer) return;
  flushTimer = setInterval(async () => {
    if (flushRunning) return;
    flushRunning = true;
    // Watchdog: a hung flush must not leave flushRunning stuck forever.
    // Abandoning is safe — the global flush lock (60s TTL) prevents overlap
    // and the flush is idempotent, so the next tick simply retries.
    try { await withTimeout(flushQuizSubmissions(), 2 * QUIZ_SUBMIT_FLUSH_INTERVAL_MS, "QuizSubmitBuffer flush"); }
    catch (err) { logger().error("QuizSubmitBuffer worker error", err); }
    finally { flushRunning = false; }
  }, QUIZ_SUBMIT_FLUSH_INTERVAL_MS);
  if (flushTimer.unref) flushTimer.unref();
  logger().info(`QuizSubmitBuffer worker started (${QUIZ_SUBMIT_FLUSH_INTERVAL_MS / 1000}s)`);
}

export async function stopQuizSubmitFlushWorker(): Promise<void> {
  if (flushTimer) { clearInterval(flushTimer); flushTimer = null; }
  try { await flushQuizSubmissions(); logger().info("QuizSubmitBuffer final flush done"); }
  catch (err) { logger().error("QuizSubmitBuffer final flush error", err); }
}
