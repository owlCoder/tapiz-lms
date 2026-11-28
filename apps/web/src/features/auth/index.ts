// Auto-generated feature barrel. Keep exports explicit to avoid TS2308 name collisions.
export { INSTITUTION_SETUP_KEY, InstitutionSetupDialog, ProtectedRoute, TapizCaptcha, TotpSetupWizard, IdleLockGuard, LoginForm, LoginLeftPanel, TwoFactorForm, FieldWrapper, SelectWrapper, RegisterSidePanel, RegisterSuccessView, PendingApprovalView, Step0StudyDetails, Step1, Step1Institution, Step2, TotpStepRecovery, TotpStepScan, TotpStepVerify } from "./components";
export { AuthContext, useAuth, useIdleLock, useSessionEndedNotice, rememberSessionEnded, IDLE_LOCK_DISABLED_MINUTES, IDLE_LOCK_PRESETS_MINUTES, useSessionLockSetting, useUpdateSessionLockSetting } from "./hooks";
export type { LoginFields, ForgotPasswordFields, ResetPasswordFields } from "./models";
export { loginSchema, forgotPasswordSchema, resetPasswordSchema } from "./schemas";
export { authService } from "@tapizlabs/sdk/auth";
