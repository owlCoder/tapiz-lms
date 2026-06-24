import { LoginResult } from "../../models/auth/LoginResult";
import { RegisterDto } from "../../models/auth/RegisterDto";
import apiClient from "../../client/apiClient";

export interface TwoFAStatus {
  enabled: boolean;
  method: "email" | "totp";
}

export interface TotpSetupResult {
  otpauthUrl: string;
  secret: string;
  recoveryCodes: string[];
}

export const authService = {
  login: (email: string, password: string) =>
    apiClient.post<LoginResult>("/auth/login", { email, password }),

  verify2FA: (email: string, code: string) =>
    apiClient.post<LoginResult>("/auth/verify-2fa", { email, code }),

  get2FAStatus: () =>
    apiClient.get<TwoFAStatus>("/auth/2fa-status"),

  toggle2FA: (enabled: boolean, method?: "email" | "totp") =>
    apiClient.post<{ message: string }>("/auth/toggle-2fa", { enabled, method }),

  initTotpSetup: () =>
    apiClient.post<TotpSetupResult>("/auth/2fa/totp/init", {}),

  confirmTotpSetup: (totpCode: string) =>
    apiClient.post<{ recoveryCodes: string[]; message: string }>("/auth/2fa/totp/confirm", { totpCode }),

  adminInitTotpSetup: (tempToken: string) =>
    apiClient.post<TotpSetupResult>("/auth/admin/totp/init", {}, { headers: { Authorization: `Bearer ${tempToken}` } }),

  adminConfirmTotpSetup: (tempToken: string, totpCode: string) =>
    apiClient.post<{ token: string; role: string; firstName: string; lastName: string; recoveryCodes: string[] }>(
      "/auth/admin/totp/confirm", { totpCode }, { headers: { Authorization: `Bearer ${tempToken}` } }
    ),

  register: (data: RegisterDto) =>
    apiClient.post<{ message: string }>("/auth/register", data),

  resetStudentPassword: (studentId: number) =>
    apiClient.post<{ message: string; temporaryPassword: string }>("/auth/reset-student-password", { studentId }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.post<{ message: string }>("/auth/change-password", { currentPassword, newPassword }),

  changePasswordAssistant: (currentPassword: string, newPassword: string) =>
    apiClient.post<{ message: string }>("/auth/change-password-assistant", { currentPassword, newPassword }),

  requestPasswordReset: (email: string): Promise<{ data: { message: string } }> =>
    apiClient.post<{ message: string }>("/auth/request-password-reset", { email }),

  confirmPasswordReset: (token: string, newPassword: string): Promise<{ data: { message: string } }> =>
    apiClient.post<{ message: string }>("/auth/confirm-password-reset", { token, newPassword }),

  updateStudentProfile: (data: { firstName?: string; lastName?: string; grupa?: number | null; universityId?: number | null; facultyId?: number | null }) =>
    apiClient.patch<{ message: string }>("/auth/student-profile", data),

  updateAssistantProfile: (data: { firstName?: string; lastName?: string; email?: string; universityId?: number | null; facultyId?: number | null }) =>
    apiClient.patch<{ message: string }>("/auth/assistant-profile", data),

  refreshToken: () =>
    apiClient.post<{ token: string; role: string; firstName: string; lastName: string }>("/auth/refresh", {}),

  getUniversities: () =>
    apiClient.get<{ id: number; name: string; shortName: string }[]>("/institutions/universities"),

  getFacultiesByUniversity: (universityId: number) =>
    apiClient.get<{ id: number; name: string; shortName: string }[]>(`/institutions/universities/${universityId}/faculties`),

  getStudyProgramsByFaculty: (facultyId: number) =>
    apiClient.get<{ id: number; name: string; shortName: string; fullName: string | null; englishName: string | null }[]>(`/institutions/faculties/${facultyId}/study-programs`),

  deactivateAccount: (password: string) =>
    apiClient.post("/auth/deactivate-account", { password }),

  deactivateStudentAccount: (password: string) =>
    apiClient.post("/auth/deactivate-student-account", { password }),

  qrGenerate: () =>
    apiClient.post<{ token: string; expiresIn: number }>("/auth/qr/generate", {}),

  qrConfirm: (token: string) =>
    apiClient.post<{ ok: boolean }>("/auth/qr/confirm", { token }, { headers: { "X-Tapiz-Client": "qr-confirm" } }),

  qrPoll: (token: string) =>
    apiClient.get<{ status: "pending" | "expired" | "confirmed"; token?: string; role?: string; firstName?: string; lastName?: string }>(
      `/auth/qr/poll/${token}`
    ),
};
