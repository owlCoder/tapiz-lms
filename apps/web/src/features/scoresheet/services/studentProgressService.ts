import apiClient from "../../../services/apiClient";

export interface StudentProgressEntry {
  academicYear: string;
  sheetId: number;
  sheetName: string;
  totalPoints: number;
  maxPoints: number;
}

export const studentProgressService = {
  get: (subjectId: number, studentId: number) =>
    apiClient.get<StudentProgressEntry[]>(
      `/score-sheets/subjects/${subjectId}/students/${studentId}/progress`,
    ),
};
