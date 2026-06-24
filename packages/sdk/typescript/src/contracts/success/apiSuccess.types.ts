// Shared API success contract (mirror of the error i18n contract).
//
// The Tapiz REST API never returns user-facing prose, including success toasts
// the UI displays. Migrated success responses carry a stable, locale-agnostic
// `code` (+ optional `params` for interpolation) plus a `message` that is only an
// English developer hint (logs/Swagger) — NOT shown to users. Consumers map
// `code` → localized text in their own i18n bundles (`success.<CODE>`), falling
// back to `message`.
//
// Mirrors `tapiz-rest-api/src/shared/successCode.ts` (`SuccessCode`). Keep
// additive and in sync as domains are migrated.

/** Stable, locale-agnostic success codes emitted by the API. */
export type ApiSuccessCode =
  // Auth domain
  | "REGISTRATION_SUCCESSFUL"
  | "TWO_FA_ENABLED"
  | "TWO_FA_DISABLED"
  | "STUDENT_PASSWORD_RESET"
  | "STUDENT_APPROVED"
  | "PASSWORD_CHANGED"
  | "PROFILE_UPDATED"
  | "ACCOUNT_DEACTIVATED"
  | "PASSWORD_RESET_LINK_SENT"
  | "PASSWORD_RESET_SUCCESSFUL"
  // UI-consumed bulk operations
  | "ATTENDANCES_BULK_ADDED"
  | "STUDENTS_BULK_ENROLLED";

/**
 * Shape of a migrated Tapiz API success response body. `code`/`params` are
 * present once an endpoint has been migrated to the success-code catalog; legacy
 * endpoints still emit only `message` (Serbian prose). Endpoint-specific extra
 * fields (e.g. `temporaryPassword`, `enrolled`) are merged alongside.
 */
export interface ApiSuccessBody {
  code?: ApiSuccessCode;
  params?: Record<string, string | number>;
  /** English developer hint for migrated endpoints, or legacy prose for un-migrated ones. */
  message?: string;
}
