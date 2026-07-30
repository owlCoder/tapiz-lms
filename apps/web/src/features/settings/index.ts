// Auto-generated feature barrel. Keep exports explicit to avoid TS2308 name collisions.
export { AboutSection, AccountSection, SecuritySection, AppearanceSection, NotificationsSection, AccessibilitySection, LanguageSection, GuideSection, DeactivationForm, PasswordChangeForm, ProfileEditForm, QrScannerModal, TwoFactorRow, PasskeysSection, SignInHistorySection, SettingsCard, SInput, SRow } from "./components";
export { useProfile, useAssistantProfile, useStudentProfile, useFacultyManagerProfile, useAdminProfile, useUpdateStudentProfile, useUpdateAssistantProfile, usePasskeys, signInWithPasskey, passkeySupported, useSignIns } from "./hooks";
export type { PasswordChangeFields, ProfileStudentFields, ProfileAssistantFields, DeactivationFields } from "./models";
export { passwordChangeSchema, profileStudentSchema, profileAssistantSchema, deactivationSchema } from "./schemas";
export { canSetEmailPreferences } from "./emailPreferenceAccess";
export { authService } from "@tapizlabs/sdk/auth";
