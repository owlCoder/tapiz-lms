import apiClient from "./apiClient";

export interface LoginResult {
  token: string;
  role: string;
  firstName: string;
  lastName: string;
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

  register: (data: RegisterDto) =>
    apiClient.post<{ message: string }>("/auth/register", data),

  resetStudentPassword: (studentId: number) =>
    apiClient.post<{ message: string }>("/auth/reset-student-password", { studentId }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.post<{ message: string }>("/auth/change-password", { currentPassword, newPassword }),

  changePasswordAssistant: (currentPassword: string, newPassword: string) =>
    apiClient.post<{ message: string }>("/auth/change-password-assistant", { currentPassword, newPassword }),
};
