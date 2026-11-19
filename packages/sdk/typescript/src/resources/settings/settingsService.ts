import type { AxiosResponse } from "axios";
import apiClient from "../../client/apiClient";
import { personalizationApi } from "../../client/personalizationApi";

/** A home page customization: section order, hidden sections and chosen shortcuts. */
export interface HomeLayoutDto {
  order: string[];
  hidden: string[];
  /** `null` means the page's designed shortcuts. */
  shortcuts: string[] | null;
}

/** The signed-in user's pinned menu pages and home page layout, kept on their account. */
export interface PersonalizationDto {
  /** `null` until the user first saves pins. */
  pinnedPages: string[] | null;
  /** `null` means the home page as designed. */
  homeLayout: HomeLayoutDto | null;
}

/** Omit a field to keep it; `null` resets it. */
export type PersonalizationUpdate = Partial<PersonalizationDto>;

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

  getPersonalization: () =>
    personalizationApi.personalizationGet() as Promise<AxiosResponse<PersonalizationDto>>,

  updatePersonalization: (update: PersonalizationUpdate) =>
    personalizationApi.personalizationUpdate(update) as Promise<AxiosResponse<PersonalizationDto>>,
};
