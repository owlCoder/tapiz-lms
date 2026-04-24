// API calls for login, register, token refresh, and password reset.
import { LoginResult } from "../models/auth/LoginResult";
import { RegisterDto } from "../models/auth/RegisterDto";
import apiClient from "./apiClient";

export const authService = {
  login: (email: string, password: string) =>
    apiClient.post<LoginResult>("/auth/login", { email, password }),

  verify2FA: (email: string, code: string) =>
    apiClient.post<LoginResult>("/auth/verify-2fa", { email, code }),

  get2FAStatus: () =>
    apiClient.get<{ enabled: boolean }>("/auth/2fa-status"),

  toggle2FA: (enabled: boolean) =>
    apiClient.post<{ message: string }>("/auth/toggle-2fa", { enabled }),

  register: (data: RegisterDto) =>
    apiClient.post<{ message: string }>("/auth/register", data),

  resetStudentPassword: (studentId: number) =>
    apiClient.post<{ message: string }>("/auth/reset-student-password", { studentId }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.post<{ message: string }>("/auth/change-password", { currentPassword, newPassword }),

  changePasswordAssistant: (currentPassword: string, newPassword: string) =>
    apiClient.post<{ message: string }>("/auth/change-password-assistant", { currentPassword, newPassword }),

  requestPasswordReset: (email: string): Promise<{ data: { message: string } }> =>
    apiClient.post<{ message: string }>("/auth/request-password-reset", { email }),

  confirmPasswordReset: (token: string, newPassword: string): Promise<{ data: { message: string } }> =>
    apiClient.post<{ message: string }>("/auth/confirm-password-reset", { token, newPassword }),
};
