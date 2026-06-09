import apiClient from "../../client/apiClient";

export const settingsService = {
  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.post<{ message: string }>("/auth/change-password", { currentPassword, newPassword }),

  changePasswordAssistant: (currentPassword: string, newPassword: string) =>
    apiClient.post<{ message: string }>("/auth/change-password-assistant", { currentPassword, newPassword }),

  updateStudentProfile: (data: { firstName?: string; lastName?: string; grupa?: number | null; universityId?: number | null; facultyId?: number | null }) =>
    apiClient.patch<{ message: string }>("/auth/student-profile", data),

  updateAssistantProfile: (data: { firstName?: string; lastName?: string; email?: string; universityId?: number | null; facultyId?: number | null }) =>
    apiClient.patch<{ message: string }>("/auth/assistant-profile", data),

  deactivateAccount: (password: string) =>
    apiClient.post("/auth/deactivate-account", { password }),

  deactivateStudentAccount: (password: string) =>
    apiClient.post("/auth/deactivate-student-account", { password }),
};
