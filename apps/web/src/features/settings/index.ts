// Auto-generated feature barrel. Keep exports explicit to avoid TS2308 name collisions.
export { AboutSection, AccountSection, DeactivationForm, PasswordChangeForm, ProfileEditForm, QrScannerModal, ProfileCard, TwoFactorRow, UpdateCheckPage, DesktopNav, MobileNav, SettingsCard, SInput, SRow } from "./components";
export { useProfile, useAssistantProfile, useStudentProfile, useFacultyManagerProfile, useAdminProfile, useUpdateStudentProfile, useUpdateAssistantProfile } from "./hooks";
export type { PasswordChangeFields, ProfileStudentFields, ProfileAssistantFields, DeactivationFields } from "./models";
export { passwordChangeSchema, profileStudentSchema, profileAssistantSchema, deactivationSchema } from "./schemas";
export { authService } from "@tapizlabs/sdk/resources/auth/authService";