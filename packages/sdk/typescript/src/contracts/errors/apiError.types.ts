// Shared API error contract (plan 07 — error i18n standardization).
//
// The Tapiz REST API never returns user-facing prose. Error responses carry a
// stable, locale-agnostic `code` (+ optional `params` for interpolation) plus a
// `message` that is only an English developer hint (logs/Swagger) — NOT shown to
// users. Consumers map `code` → localized text in their own i18n bundles
// (`errors.<CODE>`), falling back to `message`.
//
// Mirrors `tapiz-rest-api/src/shared/errorCode.ts` (`MessageCode`). Keep additive
// and in sync as domains are migrated.

/** Stable, locale-agnostic error codes emitted by the API (plan 07 phase 1 set). */
export type ApiMessageCode =
  | "ACCESS_DENIED"
  | "ACCESS_CHECK_FAILED"
  | "SUBJECT_NOT_FOUND"
  | "SUBJECT_ACCESS_DENIED"
  | "SHEET_NOT_FOUND"
  | "FILE_NOT_FOUND"
  | "MATERIAL_NOT_FOUND"
  | "MATERIAL_NOT_FOUND_OR_FORBIDDEN"
  | "USER_NOT_FOUND"
  | "SLOT_NOT_FOUND"
  | "QUESTION_BANK_NOT_FOUND"
  | "QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN";

/**
 * Shape of a Tapiz API error response body. `code`/`params` are present once an
 * endpoint has been migrated to the code-based catalog; legacy endpoints still
 * emit only `message` (Serbian prose) — both are handled by consumers.
 */
export interface ApiErrorBody {
  code?: ApiMessageCode;
  params?: Record<string, string | number>;
  /** English developer hint for migrated endpoints, or legacy prose for un-migrated ones. */
  message?: string;
}
