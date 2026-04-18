// API calls for attendance records, stats, and matrix data.
import apiClient from "./apiClient";
import type { Attendance, MyAttendance } from "../models/attendance/Attendance";
import type { AttendanceStats, AttendanceMatrix } from "../models/attendance/AttendanceStats";

export const attendanceService = {
  scan: (sessionId: number, token: string) =>
    apiClient.post<{ message: string; sessionNumber: number; recordedAt: string }>(
      "/attendance/scan", { sessionId, token },
    ),
  getMy: (subjectId: number) =>
    apiClient.get<{ attendances: MyAttendance[]; totalSessions: number }>(
      `/attendance/my?subjectId=${subjectId}`,
    ),
  getAll: (subjectId: number) =>
    apiClient.get<Attendance[]>(`/attendance/all?subjectId=${subjectId}`),
  getStats: (subjectId: number) =>
    apiClient.get<AttendanceStats>(`/attendance/stats?subjectId=${subjectId}`),
  getMatrix: (subjectId: number) =>
    apiClient.get<AttendanceMatrix>(`/attendance/matrix?subjectId=${subjectId}`),

  manualAdd: (subjectId: number, studentId: number, sessionId: number) =>
    apiClient.post<Attendance>("/attendance/manual", { subjectId, studentId, sessionId }),
  manualAddBulk: (subjectId: number, studentIds: number[], sessionId: number) =>
    apiClient.post<{ added: Attendance[]; failed: number; message: string }>(
      "/attendance/manual-bulk", { subjectId, studentIds, sessionId }
    ),
  manualDelete: (attendanceId: number, subjectId: number) =>
    apiClient.delete(`/attendance/${attendanceId}?subjectId=${subjectId}`),
};
