/**
 * Flat, additive catalog of stable, locale-agnostic SUCCESS codes.
 *
 * Mirrors the error i18n system (`errorCode.ts`): the API must never
 * emit user-facing prose, including for success toasts that the UI displays.
 * Each `SuccessCode` maps to an English developer hint via `DevHintBySuccessCode`
 * (logs/Swagger only — NOT shown to users). The frontend owns all localized text
 * (`success.<CODE>` i18n namespace), with `params` for runtime interpolation
 * (e.g. counts in bulk operations).
 *
 * Add new codes here as domains are migrated; this slice covers the `auth` domain
 * plus the three messages the UI currently displays directly.
 */
export const SuccessCode = {
  // — Auth domain ——————————————————————————————————————————————————————————
  REGISTRATION_SUCCESSFUL: "REGISTRATION_SUCCESSFUL",
  TWO_FA_ENABLED: "TWO_FA_ENABLED",
  TWO_FA_DISABLED: "TWO_FA_DISABLED",
  STUDENT_PASSWORD_RESET: "STUDENT_PASSWORD_RESET",
  STUDENT_APPROVED: "STUDENT_APPROVED",
  PASSWORD_CHANGED: "PASSWORD_CHANGED",
  PROFILE_UPDATED: "PROFILE_UPDATED",
  ACCOUNT_DEACTIVATED: "ACCOUNT_DEACTIVATED",
  PASSWORD_RESET_LINK_SENT: "PASSWORD_RESET_LINK_SENT",
  PASSWORD_RESET_SUCCESSFUL: "PASSWORD_RESET_SUCCESSFUL",
  PASSKEY_REMOVED: "PASSKEY_REMOVED",
  SESSION_REVOKED: "SESSION_REVOKED",

  // — UI-consumed bulk operations (display the message directly with counts) —
  ATTENDANCES_BULK_ADDED: "ATTENDANCES_BULK_ADDED",
  STUDENTS_BULK_ENROLLED: "STUDENTS_BULK_ENROLLED",
} as const;

export type SuccessCode = (typeof SuccessCode)[keyof typeof SuccessCode];

/**
 * English developer hint per SuccessCode (logs/Swagger only — NOT shown to
 * users). The localized user-facing text lives in the frontend `success.<CODE>`
 * i18n bundle.
 */
export const DevHintBySuccessCode: Record<SuccessCode, string> = {
  REGISTRATION_SUCCESSFUL: "Registration successful",
  TWO_FA_ENABLED: "Two-factor authentication enabled",
  TWO_FA_DISABLED: "Two-factor authentication disabled",
  STUDENT_PASSWORD_RESET: "Student password reset",
  STUDENT_APPROVED: "Student account approved",
  PASSWORD_CHANGED: "Password changed successfully",
  PROFILE_UPDATED: "Profile updated successfully",
  ACCOUNT_DEACTIVATED: "Account deactivated",
  PASSWORD_RESET_LINK_SENT: "If the email exists, a reset link has been sent",
  PASSWORD_RESET_SUCCESSFUL: "Password reset successfully",
  PASSKEY_REMOVED: "Passkey removed",
  SESSION_REVOKED: "Session revoked",

  ATTENDANCES_BULK_ADDED: "Bulk attendances added",
  STUDENTS_BULK_ENROLLED: "Students bulk-enrolled",
};
