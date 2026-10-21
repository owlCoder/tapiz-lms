import { getValkeyClient } from "./valkeyClient";
import { cacheKey } from "../../shared/cacheKey";

// Buffered submissions never expire: a pending entry is removed only after the flush committed it
// to MySQL. A TTL silently dropped submissions whenever the flush was broken for long enough.
// TTL for committed marker — must outlive the window where a student could replay a submit.
const COMMITTED_TTL_S = 72 * 3600;

export const pendingSubmitKey    = (attemptId: number) => cacheKey("quiz", "submit", "pending", attemptId);
export const committedSubmitKey  = (attemptId: number) => cacheKey("quiz", "submit", "committed", attemptId);
export const pendingSubmitsSetKey = () => cacheKey("quiz", "submit", "pending", "set");
export const attemptCounterKey   = (quizId: number, studentId: number) =>
  cacheKey("quiz", quizId, "student", studentId, "attempts");

export interface PendingSubmission {
  attemptId:     number;
  studentId:     number;
  quizId:        number;
  score:         number;
  maxScore:      number;
  answers:       { questionId: number; selectedOptions: number[] }[];
  scoreColumnId: number | null;
  submittedAt:   string; // ISO 8601
}

function isPendingSubmission(value: unknown): value is PendingSubmission {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<PendingSubmission>;
  return Number.isInteger(entry.attemptId)
    && Number.isInteger(entry.studentId)
    && Number.isInteger(entry.quizId)
    && typeof entry.score === "number"
    && Number.isFinite(entry.score)
    && typeof entry.maxScore === "number"
    && Number.isFinite(entry.maxScore)
    && Array.isArray(entry.answers)
    && entry.answers.every((answer) => (
      answer
      && Number.isInteger(answer.questionId)
      && Array.isArray(answer.selectedOptions)
      && answer.selectedOptions.every((option) => Number.isInteger(option))
    ))
    && (entry.scoreColumnId === null || Number.isInteger(entry.scoreColumnId))
    && typeof entry.submittedAt === "string";
}

export function parsePendingSubmission(raw: string): PendingSubmission | null {
  try {
    const value: unknown = JSON.parse(raw);
    return isPendingSubmission(value) ? value : null;
  } catch {
    return null;
  }
}

export type BufferResult = "ok" | "already_pending" | "already_committed";

// Single Lua round-trip:
//   KEYS[1] = pendingSubmitKey(attemptId)
//   KEYS[2] = committedSubmitKey(attemptId)
//   KEYS[3] = pendingSubmitsSetKey()
//   KEYS[4] = attemptCounterKey(quizId, studentId)
//   ARGV[1] = serialized PendingSubmission JSON
//   ARGV[2] = unused (formerly the pending TTL; kept so argument positions stay stable)
//   ARGV[3] = attempt counter TTL seconds
const BUFFER_SCRIPT = `
if redis.call('EXISTS', KEYS[2]) == 1 then return "already_committed" end
local set = redis.call('SET', KEYS[1], ARGV[1], 'NX')
if not set then return "already_pending" end
redis.call('SADD', KEYS[3], KEYS[1])
redis.call('INCR', KEYS[4])
redis.call('EXPIRE', KEYS[4], tonumber(ARGV[3]))
return "ok"
`;

export async function bufferSubmission(
  entry: PendingSubmission,
  counterTtlSeconds: number,
): Promise<BufferResult> {
  const valkey = getValkeyClient();
  const result = await valkey.eval(
    BUFFER_SCRIPT,
    4,
    pendingSubmitKey(entry.attemptId),
    committedSubmitKey(entry.attemptId),
    pendingSubmitsSetKey(),
    attemptCounterKey(entry.quizId, entry.studentId),
    JSON.stringify(entry),
    "0",
    String(counterTtlSeconds),
  ) as string;
  return result as BufferResult;
}

export async function readBufferedSubmission(attemptId: number): Promise<PendingSubmission | null> {
  try {
    const raw = await getValkeyClient().get(pendingSubmitKey(attemptId));
    if (raw === null) return null;
    return parsePendingSubmission(raw);
  } catch {
    return null;
  }
}

export async function isSubmissionCommitted(attemptId: number): Promise<boolean> {
  try {
    return (await getValkeyClient().exists(committedSubmitKey(attemptId))) === 1;
  } catch {
    return false;
  }
}

export async function getBufferedAttemptCount(quizId: number, studentId: number): Promise<number> {
  try {
    const raw = await getValkeyClient().get(attemptCounterKey(quizId, studentId));
    if (raw === null) return 0;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export { COMMITTED_TTL_S };
