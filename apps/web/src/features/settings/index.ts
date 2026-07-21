// Auto-generated feature barrel. Keep exports explicit to avoid TS2308 name collisions.
export { AboutSection, AccountSection, AppearanceSection, NotificationsSection, AccessibilitySection, LanguageSection, GuideSection, DeactivationForm, PasswordChangeForm, ProfileEditForm, QrScannerModal, ProfileCard, TwoFactorRow, SettingsCard, SInput, SRow } from "./components";
export { useProfile, useAssistantProfile, useStudentProfile, useFacultyManagerProfile, useAdminProfile, useUpdateStudentProfile, useUpdateAssistantProfile } from "./hooks";
export type { PasswordChangeFields, ProfileStudentFields, ProfileAssistantFields, DeactivationFields } from "./models";
export { passwordChangeSchema, profileStudentSchema, profileAssistantSchema, deactivationSchema } from "./schemas";
export { authService } from "@tapizlabs/sdk/auth";