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

/** Stable, locale-agnostic error codes emitted by the API (plan 07). */
export type ApiMessageCode =
  // Phase 1 — shared cross-domain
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
  | "QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN"
  // Resource not found
  | "STUDENT_NOT_FOUND"
  | "MANAGER_NOT_FOUND"
  | "FACULTY_NOT_FOUND"
  | "ASSISTANT_NOT_FOUND"
  | "DEPARTMENT_NOT_FOUND"
  | "UNIVERSITY_NOT_FOUND"
  | "PROGRAM_NOT_FOUND"
  | "PROGRAM_NOT_FOUND_OR_NOT_IN_FACULTY"
  | "CHAIR_NOT_FOUND"
  | "ADMIN_NOT_FOUND"
  | "PLAN_NOT_FOUND"
  | "TAG_NOT_FOUND"
  | "QUIZ_NOT_FOUND"
  | "QUIZ_NOT_FOUND_OR_FORBIDDEN"
  | "ACTIVITY_NOT_FOUND"
  | "ACTIVITY_NOT_FOUND_OR_FORBIDDEN"
  | "POST_NOT_FOUND"
  | "POST_NOT_FOUND_OR_FORBIDDEN"
  | "FORM_NOT_FOUND"
  | "FORM_NOT_FOUND_OR_FORBIDDEN"
  | "DOCUMENT_NOT_FOUND"
  | "FOLDER_NOT_FOUND"
  | "PARENT_FOLDER_NOT_FOUND"
  | "TARGET_FOLDER_NOT_FOUND"
  | "COLUMN_NOT_FOUND"
  | "ROW_NOT_FOUND"
  | "QUESTION_NOT_FOUND"
  | "ATTEMPT_NOT_FOUND"
  | "ATTEMPT_NOT_FOUND_OR_SUBMITTED"
  | "SUBMISSION_NOT_FOUND"
  | "ATTENDANCE_NOT_FOUND"
  | "LICENSE_NOT_FOUND"
  | "NEWS_NOT_FOUND"
  | "TASK_NOT_FOUND"
  | "REGISTRATION_NOT_FOUND"
  | "LINK_NOT_FOUND"
  | "NO_SUBMISSION_FOR_ACTIVITY"
  // Score sheet
  | "SHEET_LOCKED"
  | "SHEET_ID_REQUIRED"
  | "VERSION_ID_REQUIRED"
  | "SHEET_ROW_ID_REQUIRED"
  // Auth / account
  | "ACCOUNT_DEACTIVATED"
  | "ACCOUNT_PENDING_APPROVAL"
  | "ACCOUNT_ALREADY_APPROVED"
  | "USER_NOT_ACTIVE"
  | "INVALID_PASSWORD"
  | "INVALID_CREDENTIALS"
  | "INVALID_TOKEN"
  | "INVALID_TOKEN_FOR_ACCOUNT"
  | "TOKEN_EXPIRED"
  | "SESSION_EXPIRED"
  | "INVALID_OR_EXPIRED_CODE"
  | "INVALID_TOTP_CODE"
  | "CURRENT_PASSWORD_INCORRECT"
  | "PASSWORD_TOO_SHORT"
  | "EMAIL_DOMAIN_RESTRICTED"
  | "ENROLLMENT_YEAR_INVALID"
  // Access control
  | "NOT_ENROLLED"
  | "STUDENT_NOT_IN_FACULTY"
  | "SUBJECT_DOES_NOT_BELONG"
  | "ATTEMPT_NOT_ALLOWED"
  | "RECIPIENT_NOT_MEMBER"
  | "RECIPIENT_NOT_ASSISTANT"
  | "RESULTS_NOT_PUBLIC"
  | "SELF_ENROLL_NOT_ALLOWED"
  | "SELF_UNENROLL_NOT_ALLOWED"
  | "ONLY_OWNER_CAN_REMOVE_ASSISTANTS"
  | "ONLY_OWNER_CAN_ADD_ASSISTANTS"
  | "CANNOT_REMOVE_SELF_AS_OWNER"
  | "CANNOT_ENROLL_OTHER_FACULTY"
  | "CANNOT_SHARE_WITH_SELF"
  // Conflict / duplicate
  | "EMAIL_ALREADY_IN_USE"
  | "TAG_ALREADY_EXISTS"
  | "SUBJECT_ALREADY_EXISTS"
  | "SUBJECT_ALREADY_ACTIVE"
  | "ATTENDANCE_ALREADY_RECORDED"
  | "INDEX_ALREADY_REGISTERED"
  | "STUDENT_ALREADY_ENROLLED"
  | "ASSISTANT_ALREADY_OWNER"
  | "ASSISTANT_ALREADY_ASSIGNED"
  | "SLOT_FULL"
  | "SLOT_ALREADY_REGISTERED"
  | "DOCUMENT_BEING_EDITED"
  | "QUESTION_LOCKED"
  | "QUESTION_BANK_LOCKED"
  | "QUIZ_ALREADY_ACTIVE"
  | "ATTEMPT_ALREADY_SUBMITTED"
  | "LEASE_EXPIRED"
  // Quiz / attempt
  | "QUIZ_NOT_AVAILABLE"
  | "QUIZ_CLOSED"
  | "ATTEMPT_TIME_EXPIRED"
  | "ATTEMPTS_EXHAUSTED"
  | "ATTEMPT_NOT_COMPLETED"
  // Forms
  | "FORM_CLOSED"
  | "FORM_NOT_OPEN_YET"
  | "FORM_NOT_AVAILABLE"
  | "FORM_NOT_LINKED"
  | "FORM_ALREADY_RESPONDED"
  // Files / uploads
  | "FILE_TOO_LARGE"
  | "FILE_WRONG_SUBMISSION"
  | "FILE_WRONG_MATERIAL"
  | "FILE_WRONG_POST"
  | "FILE_WRONG_ACTIVITY"
  | "INVALID_FILE_TYPE"
  | "UPLOAD_NOT_OPEN"
  | "UPLOAD_CLOSED"
  | "UPLOAD_CLOSED_CANNOT_DELETE"
  // Documents / folders
  | "FOLDER_SELF_PARENT"
  | "FOLDER_DEPTH_EXCEEDED"
  // Slots / sessions
  | "SLOT_NOT_ACTIVE"
  | "SLOT_NOT_BELONG_TO_SUBJECT"
  | "SLOT_ALREADY_PAST"
  | "INVALID_SLOT_TYPE"
  | "INVALID_SLOT_COUNT"
  | "QR_CODE_EXPIRED"
  | "INVALID_QR_CODE"
  | "SETUP_SESSION_EXPIRED"
  | "EDIT_SESSION_MISSING"
  // Subjects
  | "SUBJECT_NOT_ACTIVE"
  | "SUBJECT_REQUIRED"
  | "SUBJECT_AND_ASSISTANT_REQUIRED"
  | "SUBJECT_NAME_AND_CODE_REQUIRED"
  | "SUBJECT_LIST_EMPTY"
  // Assistants
  | "ASSISTANT_REQUIRED"
  // License
  | "LICENSE_NOT_AVAILABLE"
  | "LICENSE_MAIL_NOT_CONFIGURED"
  | "ONLY_DEACTIVATED_LICENSE_CAN_REACTIVATE"
  | "ONLY_ACTIVE_LICENSE_CAN_DEACTIVATE"
  | "INVALID_LICENSE_KEY"
  // Posts / dates
  | "EXPIRY_BEFORE_PUBLISH"
  | "INVALID_EXPIRY_DATE"
  // Misc validation
  | "INVALID_ACADEMIC_YEAR_FORMAT"
  | "INDEX_RANGE_INVALID"
  | "GROUP_RANGE_INVALID"
  | "MAX_QUESTIONS_EXCEEDED"
  | "NO_CHANGES_TO_UPDATE"
  | "IMPORT_ONLY_NUMERIC_COLUMNS"
  | "RECIPIENT_EMAIL_REQUIRED"
  | "RECIPIENT_EMAIL_NOT_DEFINED"
  | "UNSUPPORTED_TOKEN_REFRESH"
  | "UNKNOWN_PLAN"
  | "SELECTED_PROGRAM_NOT_FOUND_OR_INACTIVE"
  | "PROGRAM_REPOSITORY_UNAVAILABLE"
  | "PLAN_SUBJECTS_LIMIT_REACHED"
  // Shared resource / calendar codes
  | "RESOURCE_NOT_FOUND"
  | "RESOURCE_BOOKING_CONFLICT";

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
  /** Correlation id echoed by the API for support and server-log lookup. */
  requestId?: string;
}
