import apiClient from "./apiClient";

export interface RestoreResult {
  subjectId: number;
  enrolledStudents: number;
  sessionsRestored: number;
  attendancesRestored: number;
  scoreSheetsRestored: number;
  warnings: string[];
  message: string;
}

export const backupService = {
  exportSubject: (subjectId: number) =>
    apiClient.get(`/backup/subjects/${subjectId}`, { responseType: "blob" }),

  restoreSubject: (subjectId: number, backup: object) =>
    apiClient.post<RestoreResult>(`/backup/subjects/${subjectId}/restore`, backup),
};
