import apiClient from "./apiClient";

export interface LoginResult {
  token?: string;
  role?: string;
  firstName?: string;
  lastName?: string;
  twoFactorRequired?: boolean;
  email?: string;
}

export interface RegisterDto {
  smer: string;
  indexNumber: number;
  enrollmentYear: number;
  lastName: string;
  firstName: string;
  email: string;
  password: string;
}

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
};
