export const ErrorCode = {
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  VALIDATION: "VALIDATION",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  GONE: "GONE",
  INTERNAL: "INTERNAL",
  PLAN_LIMIT_REACHED: "PLAN_LIMIT_REACHED",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export const StatusByCode: Record<ErrorCode, number> = {
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  GONE: 410,
  INTERNAL: 500,
  PLAN_LIMIT_REACHED: 403,
};

/**
 * Flat, additive catalog of stable, locale-agnostic error codes (plan 07).
 *
 * The API must never emit user-facing prose. Each `MessageCode` is mapped to an
 * HTTP status via `StatusByMessageCode` and to an English developer hint via
 * `DevHintByMessageCode` (logs/Swagger only — NOT shown to users). The frontend
 * owns all localized text (`errors.<CODE>` i18n namespace).
 *
 * Add new codes here as domains are migrated; keep existing `ErrorCode`/
 * `StatusByCode` untouched (they only carry HTTP status).
 */
export const MessageCode = {
  ACCESS_DENIED: "ACCESS_DENIED",
  ACCESS_CHECK_FAILED: "ACCESS_CHECK_FAILED",
  SUBJECT_NOT_FOUND: "SUBJECT_NOT_FOUND",
  SUBJECT_ACCESS_DENIED: "SUBJECT_ACCESS_DENIED",
  SHEET_NOT_FOUND: "SHEET_NOT_FOUND",
  FILE_NOT_FOUND: "FILE_NOT_FOUND",
  MATERIAL_NOT_FOUND: "MATERIAL_NOT_FOUND",
  MATERIAL_NOT_FOUND_OR_FORBIDDEN: "MATERIAL_NOT_FOUND_OR_FORBIDDEN",
  USER_NOT_FOUND: "USER_NOT_FOUND",
  SLOT_NOT_FOUND: "SLOT_NOT_FOUND",
  QUESTION_BANK_NOT_FOUND: "QUESTION_BANK_NOT_FOUND",
  QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN: "QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN",
} as const;

export type MessageCode = (typeof MessageCode)[keyof typeof MessageCode];

/** HTTP status per MessageCode. */
export const StatusByMessageCode: Record<MessageCode, number> = {
  ACCESS_DENIED: 403,
  ACCESS_CHECK_FAILED: 500,
  SUBJECT_NOT_FOUND: 404,
  SUBJECT_ACCESS_DENIED: 403,
  SHEET_NOT_FOUND: 404,
  FILE_NOT_FOUND: 404,
  MATERIAL_NOT_FOUND: 404,
  MATERIAL_NOT_FOUND_OR_FORBIDDEN: 403,
  USER_NOT_FOUND: 404,
  SLOT_NOT_FOUND: 404,
  QUESTION_BANK_NOT_FOUND: 404,
  QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN: 403,
};

/** English developer hint per MessageCode — for logs/Swagger only, never shown to users. */
export const DevHintByMessageCode: Record<MessageCode, string> = {
  ACCESS_DENIED: "Access denied",
  ACCESS_CHECK_FAILED: "Failed to check access",
  SUBJECT_NOT_FOUND: "Subject not found",
  SUBJECT_ACCESS_DENIED: "No access to this subject",
  SHEET_NOT_FOUND: "Score sheet not found",
  FILE_NOT_FOUND: "File not found",
  MATERIAL_NOT_FOUND: "Material not found",
  MATERIAL_NOT_FOUND_OR_FORBIDDEN: "Material not found or no permission",
  USER_NOT_FOUND: "User not found",
  SLOT_NOT_FOUND: "Slot not found",
  QUESTION_BANK_NOT_FOUND: "Question bank not found",
  QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN: "Question bank not found or no permission",
};
