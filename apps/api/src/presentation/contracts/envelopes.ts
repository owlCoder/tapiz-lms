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
  /** Echoed x-request-id for support correlation; additive for existing clients. */
  requestId: z.string().min(1).max(128).optional(),
});

/**
 * HTTP status codes that `withErrors` can attach the standard error envelope to.
 *
 * Deliberately a closed union rather than `number`: it is the list of statuses this API actually
 * returns, so a typo (`4001`) or a status nothing maps to is a compile error at the contract
 * instead of an entry that silently ships into the OpenAPI document and both SDKs. Extend it when
 * a route genuinely starts returning a new status.
 */
export type ErrorStatus =
  | 400 | 401 | 403 | 404 | 409 | 410 | 413 | 415 | 423 | 500 | 502 | 503;

type ErrorResponses<TStatuses extends readonly ErrorStatus[]> = {
  [K in TStatuses[number]]: { json: typeof errorEnvelopeSchema };
};

/**
 * Attaches the standard error envelope to the listed statuses.
 *
 * Every contract declares its own error responses, and 2225 of the 2234 error entries across the
 * codebase were the byte-identical `{ json: errorEnvelopeSchema }` — roughly 1700 lines of repeat
 * whose only effect was to make an added status easy to forget. Listing the statuses stays
 * explicit (they are part of the published API and differ per route); only the identical value is
 * factored out.
 *
 * The return type is mapped, not widened, so `respond()` still type-checks a payload against the
 * exact status set of its contract. The nine responses that legitimately use a different schema
 * (`oauthErrorSchema`, `healthReadyResultSchema`, …) keep declaring it inline — spread this first
 * and override, or skip the helper entirely.
 */
export function withErrors<
  TSuccess extends Record<number, unknown>,
  const TStatuses extends readonly ErrorStatus[],
>(success: TSuccess, statuses: TStatuses): TSuccess & ErrorResponses<TStatuses> {
  const responses = { ...success } as Record<number, unknown>;
  for (const status of statuses) responses[status] = { json: errorEnvelopeSchema };
  return responses as TSuccess & ErrorResponses<TStatuses>;
}
