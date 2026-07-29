import { z } from "zod";

/** Mirrors `Domain/types.ts`'s `SessionType` union (also `Application/services/session/sessionShared.ts`'s `VALID_SESSION_TYPES`). */
export const sessionTypeSchema = z.enum([
  "Predavanja",
  "Računarske vežbe",
  "Auditorne vežbe",
  "Laboratorijske vežbe",
  "Konsultacije",
]);

/**
 * Trimmed `Assistant` projection for session responses — never expose the full domain
 * object (it carries `passwordHash`), mirrors `sessionSubjectSchema`'s trimming below.
 */
export const sessionAssistantSchema = z.object({
  id: z.int(),
  firstName: z.string(),
  lastName: z.string(),
});

/**
 * Mirrors `Application/services/session/sessionShared.ts`'s `SessionQrPayload` (built by
 * `toSessionQrPayload`) — the shape returned by `generateQR`/`rotateQR`/`getActiveBySubject`.
 */
export const qrSessionSchema = z.object({
  sessionId: z.int(),
  sessionNumber: z.int(),
  sessionType: sessionTypeSchema,
  assistantId: z.int(),
  assistantName: z.string(),
  qrDataUrl: z.string(),
  expiresAt: z.string(),
  expiresInSeconds: z.int(),
  // Effective roll cadence (subject override ?? global default), already resolved server-side.
  // Additive field — clients that ignore it keep working unchanged.
  rotateIntervalSeconds: z.int().min(10).max(300),
});

export const qrSessionListSchema = z.array(qrSessionSchema);

/**
 * Mirrors the `Subject` row joined by `SessionBaseRepository`'s `findAllBySubject`/
 * `findActiveBySubject`/`findById` (left join on `subjects`, no nested `assistant`/`sessions`).
 */
export const sessionSubjectSchema = z.object({
  id: z.int(),
  name: z.string(),
  code: z.string(),
  academicYear: z.string(),
  sortOrder: z.int(),
  absenceThreshold: z.int(),
  sessionTypeLimits: z.record(z.string(), z.int()),
  isActive: z.boolean(),
  allowSelfEnrollment: z.boolean(),
  smer: z.string(),
  createdAt: z.string(),
  assistant_id: z.int(),
});

/**
 * Mirrors `Domain/models/Session.ts`'s full `Session` entity as returned verbatim (raw
 * `c.json(result.value)`) by the legacy `GET /sessions/` (assistant, all sessions for a subject)
 * handler. NOT used by `GET /sessions/active`, which maps through `toSessionQrPayload` instead
 * (see `qrSessionSchema`).
 */
export const sessionSchema = z.object({
  id: z.int(),
  sessionNumber: z.int(),
  qrToken: z.string(),
  qrExpiresAt: z.string(),
  isActive: z.boolean(),
  sessionType: sessionTypeSchema,
  createdAt: z.string(),
  subject: sessionSubjectSchema,
  assistant: sessionAssistantSchema,
});

export const sessionListSchema = z.array(sessionSchema);

/**
 * Mirrors the legacy `GET /sessions/student` handler's hand-mapped projection (only
 * `id`/`sessionNumber`/`sessionType`/`isActive`/`createdAt`/`assistant` — no `qrToken`/`qrExpiresAt`/`subject`).
 */
export const studentSessionSchema = z.object({
  id: z.int(),
  sessionNumber: z.int(),
  sessionType: sessionTypeSchema,
  isActive: z.boolean(),
  createdAt: z.string(),
  assistant: sessionAssistantSchema,
});

export const studentSessionListSchema = z.array(studentSessionSchema);

/** Mirrors the legacy handlers' `{ message: "..." }` bodies for delete/invalidate. */
export const messageResultSchema = z.object({
  message: z.string(),
});
