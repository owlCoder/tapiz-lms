// API calls for attendance records, stats, and matrix data.
import apiClient from "../../client/apiClient";
import type { ApiSuccessBody } from "../../contracts/success/apiSuccess.types";
import type { Attendance, MyAttendance } from "../../shared/models/Attendance";
import type { AttendanceStats, AttendanceMatrix, AttendanceWeeklyTrend, AttendanceHeatmap, AttendanceSubjectSummary } from "../../shared/models/AttendanceStats";
import type { PageResult } from "../../types/pagination";
import type { Row } from "../../shared/types/StatsRow";
import type { SortKey, SortDir } from "../../shared/types/StatsRow";

export const attendanceService = {
  scan: (sessionId: number, token: string) =>
    apiClient.post<{ message: string; sessionNumber: number; recordedAt: string }>(
      "/attendance/scan", { sessionId, token },
    ),
  // "Moj QR": short-lived signed identity token the student renders as a personal QR code.
  myQrToken: () =>
    apiClient.get<{ token: string; expiresIn: number }>("/attendance/my-qr-token"),
  // Assistant scans a student's personal QR to record that student's attendance.
  scanStudent: (sessionId: number, studentToken: string) =>
    apiClient.post<{
      message: string;
      sessionNumber: number;
      recordedAt: string;
      student: { id: number; firstName: string; lastName: string };
    }>("/attendance/scan-student", { sessionId, studentToken }),
  getMy: (subjectId: number) =>
    apiClient.get<{ attendances: MyAttendance[]; totalSessions: number }>(
      `/attendance/my?subjectId=${subjectId}`,
    ),
  getMyAll: () =>
    apiClient.get<{ subjects: AttendanceSubjectSummary[] }>("/attendance/my-all"),
  getAll: (subjectId: number, page = 1, limit = 50) =>
    apiClient.get<PageResult<Attendance>>(`/attendance/all?subjectId=${subjectId}&page=${page}&limit=${limit}`),
  // Fetches every attendance record for a subject by paging through the
  // /attendance/all endpoint. The endpoint caps `limit` at 100, so we walk
  // pages until all records are collected instead of requesting them in one shot.
  getAllFlat: async (subjectId: number) => {
    const LIMIT = 100;
    const first = await apiClient.get<PageResult<Attendance>>(
      `/attendance/all?subjectId=${subjectId}&page=1&limit=${LIMIT}`,
    );
    const all = [...first.data.data];
    const totalPages = first.data.totalPages ?? 1;
    for (let page = 2; page <= totalPages; page++) {
      const r = await apiClient.get<PageResult<Attendance>>(
        `/attendance/all?subjectId=${subjectId}&page=${page}&limit=${LIMIT}`,
      );
      all.push(...r.data.data);
    }
    return { ...first, data: all };
  },
  getSessionRoster: (sessionId: number) =>
    apiClient.get<{ student: Pick<Attendance["student"], "id" | "firstName" | "lastName" | "indexNumber" | "enrollmentYear" | "smer">; recordedAt: string }[]>(`/attendance/session-roster/${sessionId}`),
  /** Accepted scans still waiting for the database, and whether saving them works. */
  getSessionBuffer: (sessionId: number) =>
    apiClient.get<SessionBufferStatus>(`/attendance/session-buffer/${sessionId}`),
  getBySession: (sessionId: number) =>
    apiClient.get<Attendance[]>(`/attendance/by-session/${sessionId}`),
  getStats: (subjectId: number) =>
    apiClient.get<AttendanceStats>(`/attendance/stats?subjectId=${subjectId}`),
  getMatrix: (subjectId: number) =>
    apiClient.get<AttendanceMatrix>(`/attendance/matrix?subjectId=${subjectId}`),
  getWeeklyTrend: (subjectId: number) =>
    apiClient.get<AttendanceWeeklyTrend>(`/attendance/weekly-trend?subjectId=${subjectId}`),
  // Attendance bucketed by weekday/hour. `minSessions` is the suppression threshold: buckets
  // backed by fewer sessions are omitted server-side rather than shown as a trend (API default 2,
  // range 1–10).
  getHeatmap: (subjectId: number, minSessions?: number) => {
    const params = new URLSearchParams({ subjectId: String(subjectId) });
    if (minSessions !== undefined) params.set("minSessions", String(minSessions));
    return apiClient.get<AttendanceHeatmap>(`/attendance/heatmap?${params}`);
  },

  manualAdd: (subjectId: number, studentId: number, sessionId: number) =>
    apiClient.post<Attendance>("/attendance/manual", { subjectId, studentId, sessionId }),
  manualAddBulk: (subjectId: number, studentIds: number[], sessionId: number) =>
    apiClient.post<ApiSuccessBody & { added: Attendance[]; duplicates: Attendance[] }>(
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

export interface SessionBufferStatus {
  /** False when the scan buffer could not be read: pending scans are unknown, not zero. */
  cacheAvailable: boolean;
  pending: number | null;
  pendingStudentIds: number[];
  oldestPendingAt: string | null;
  lastFlushAt: string | null;
  lastFlushError: { at: string; failedSessions: number } | null;
}
