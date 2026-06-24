import { z } from "zod";

/**
 * Mirrors `sendSuccess` (`errorHandler.ts`): `{ code, params?, message, ...extra }`.
 * `extra` fields are merged in by callers — pass them as `extra` to widen the envelope.
 */
export function successEnvelopeSchema<TExtra extends z.ZodRawShape>(extra?: TExtra) {
  const base = {
    code: z.string(),
    params: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
    message: z.string(),
  };
  return z.object(extra ? { ...base, ...extra } : base);
}

/**
 * Mirrors the real range of `errorHandler`/`sendError` output, not just the structured-error
 * branch: `code` is present for `StructuredError`/`ErrCode(...)` results (the only kind any
 * auth/institution service method returns as of this gate — verified by grepping for bare
 * `Err("...")` calls in those domains), but framework-level rejections that throw before a
 * handler runs (Zod body/param/query validation in `validate.ts`, role/header checks in
 * `auth.ts`) go through Hono's generic `HTTPException` path and legitimately have no `code`,
 * only `{ message }`. Making `code` optional here reflects that boundary honestly instead of
 * claiming a guarantee the middleware layer doesn't make.
 */
export const errorEnvelopeSchema = z.object({
  code: z.string().optional(),
  params: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
  message: z.string(),
});
