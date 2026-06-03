import apiClient from "../../../services/apiClient";

export type ActivityEntity = "post" | "material" | "quiz" | "form" | "session" | "scoresheet" | "practical";
export type ActivityAction  = "created" | "updated" | "deleted" | "published" | "unpublished" | "locked" | "graded" | "submitted";

export interface ActivityLogDto {
  id: number;
  assistantId: number | null;
  facultyId:   number | null;
  subjectId:   number | null;
  entity:      ActivityEntity;
  action:      ActivityAction;
  entityId:    number | null;
  entityTitle: string;
  createdAt:   string;
}

export const activityLogService = {
  getMy: (days = 7) =>
    apiClient.get<ActivityLogDto[]>("/activity-log/my", { params: { days } }),

  getFaculty: (days = 7) =>
    apiClient.get<ActivityLogDto[]>("/activity-log/faculty", { params: { days } }),

  getBySubject: (subjectId: number, days = 7) =>
    apiClient.get<ActivityLogDto[]>(`/activity-log/subject/${subjectId}`, { params: { days } }),
};
