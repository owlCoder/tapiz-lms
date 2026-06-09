// API calls for attendance records, stats, and matrix data.
import apiClient from "../../../services/apiClient";
import type { Attendance, MyAttendance } from "../../../shared/models/Attendance";
import type { AttendanceStats, AttendanceMatrix } from "../../../shared/models/AttendanceStats";
import type { PageResult } from "../../../types/pagination";
import type { Row } from "../../../shared/types/StatsRow";
import type { SortKey, SortDir } from "../../../shared/types/StatsRow";

export const attendanceService = {
  scan: (sessionId: number, token: string) =>
    apiClient.post<{ message: string; sessionNumber: number; recordedAt: string }>(
      "/attendance/scan", { sessionId, token },
    ),
  getMy: (subjectId: number) =>
    apiClient.get<{ attendances: MyAttendance[]; totalSessions: number }>(
      `/attendance/my?subjectId=${subjectId}`,
    ),
  getAll: (subjectId: number, page = 1, limit = 50) =>
    apiClient.get<PageResult<Attendance>>(`/attendance/all?subjectId=${subjectId}&page=${page}&limit=${limit}`),
  getAllFlat: (subjectId: number) =>
    apiClient.get<PageResult<Attendance>>(`/attendance/all?subjectId=${subjectId}&page=1&limit=5000`)
      .then(r => ({ ...r, data: r.data.data })),
  getBySession: (sessionId: number) =>
    apiClient.get<Attendance[]>(`/attendance/by-session/${sessionId}`),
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

  getStudentStatsPaged: (
    subjectId: number,
    page: number,
    limit: number,
    search: string | undefined,
    sortKey: SortKey,
    sortDir: SortDir,
    absenceThreshold: number,
  ) => {
    const params = new URLSearchParams({
      subjectId: String(subjectId),
      page: String(page),
      limit: String(limit),
      sortKey,
      sortDir,
      absenceThreshold: String(absenceThreshold),
    });
    if (search) params.set("search", search);
    return apiClient.get<PageResult<Row>>(`/attendance/student-stats?${params}`);
  },
};
