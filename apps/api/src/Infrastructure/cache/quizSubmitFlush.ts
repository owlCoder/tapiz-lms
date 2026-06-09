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
} from "./quizSubmitBuffer";
import { cacheKey } from "../../shared/cacheKey";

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

export async function flushQuizSubmissions(): Promise<{ flushed: number; skipped: number }> {
  const valkey = getValkeyClient();

  const lockAcquired = await valkey.set(flushLockKey(), "1", "EX", FLUSH_LOCK_TTL_S, "NX");
  if (!lockAcquired) return { flushed: 0, skipped: 0 };

  try {
    return await _doFlush(valkey);
  } finally {
    await valkey.del(flushLockKey()).catch(() => {});
  }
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
    try {
      const colMeta = colMap.get(columnId);
      if (!colMeta) continue;
      const { sheetId } = colMeta;

      const studentIds = group.map(e => e.studentId);

      // Fetch all matching score_rows in one query
      const rowsResult = await db.execute(sql`
        SELECT id AS row_id, "studentId" AS student_id
        FROM score_rows
        WHERE sheet_id = ${sheetId}
          AND "studentId" = ANY(${studentIds}::int[])
      `);

      const rowMap = new Map<number, number>();
      for (const r of rowsResult.rows as Array<{ row_id: number; student_id: number }>) {
        rowMap.set(Number(r.student_id), Number(r.row_id));
      }

      // Bulk upsert score cells for all students in this column group
      const cells = group
        .map(e => ({ rowId: rowMap.get(e.studentId), columnId, score: e.score }))
        .filter((c): c is { rowId: number; columnId: number; score: number } => c.rowId !== undefined);

      if (cells.length === 0) continue;

      await flushScoreCellRepo.upsertCells(
        cells.map(c => ({ rowId: c.rowId, columnId: c.columnId, value: String(c.score) }))
      );
    } catch (err) {
      // Score cell errors are non-fatal — grades can be synced later. Log and continue.
      logger().error(`[QuizSubmitBuffer._flushScoreCells] columnId=${columnId}`, err);
    }
  }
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
    try { await flushQuizSubmissions(); }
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
