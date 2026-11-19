// React Query hooks for attendance records and statistics.
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { attendanceService } from "@tapizlabs/sdk/attendance";
import { qk } from "../../../shared/queryKeys";
import type { SortKey, SortDir } from "../../../shared/types/StatsRow";

// Share the same cache shape with the scanner: request start time protects scans
// accepted while an older roster request was in flight.
export function useSessionRoster(sessionId: number | null) {
  return useQuery({
    queryKey: qk.attendanceSessionRoster(sessionId!),
    queryFn: async () => {
      const startedAt = Date.now();
      const response = await attendanceService.getSessionRoster(sessionId!);
      return { rows: response.data, startedAt };
    },
    enabled: sessionId !== null,
    staleTime: 0,
    refetchInterval: 10_000,
  });
}

/** Pending-scan count and save health for the selected session; polled like the roster. */
export function useSessionBuffer(sessionId: number | null, shouldPoll: () => boolean = () => true) {
  return useQuery({
    queryKey: ["attendance", "session-buffer", sessionId],
    // Stamp the fetch time so the age of the oldest pending scan is computed without reading
    // the clock during render.
    queryFn: () => attendanceService.getSessionBuffer(sessionId!).then((r) => ({ ...r.data, fetchedAt: Date.now() })),
    enabled: sessionId !== null,
    staleTime: 0,
    // Finish saving accepted scans even if the selected session has just closed.
    refetchInterval: (query) => shouldPoll() || (query.state.data?.pending ?? 0) > 0 ? 10_000 : false,
  });
}

export function useAttendances(subjectId: number | null, page = 1, limit = 50) {
  return useQuery({
    queryKey: qk.attendances(subjectId!, page, limit),
    queryFn: () => attendanceService.getAll(subjectId!, page, limit).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 2 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
}

export function useAttendancesFlat(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendances(subjectId!, 1, 5000),
    queryFn: () => attendanceService.getAllFlat(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 2 * 60 * 1000,
  });
}

export function useAttendanceStats(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendanceStats(subjectId!),
    queryFn: () => attendanceService.getStats(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 2 * 60 * 1000,
  });
}

export function useAttendanceMatrix(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendanceMatrix(subjectId!),
    queryFn: () => attendanceService.getMatrix(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 2 * 60 * 1000,
  });
}

export function useAttendanceWeeklyTrend(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendanceWeeklyTrend(subjectId!),
    queryFn: () => attendanceService.getWeeklyTrend(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 5 * 60 * 1000, // matches backend cache TTL
  });
}

/**
 * Attendance bucketed by weekday/hour. `minSessions` is the server-side suppression threshold
 * and is part of the query key, so changing it refetches rather than reusing a differently
 * filtered aggregate.
 */
export function useAttendanceHeatmap(subjectId: number | null, minSessions = 2) {
  return useQuery({
    queryKey: qk.attendanceHeatmap(subjectId!, minSessions),
    queryFn: () => attendanceService.getHeatmap(subjectId!, minSessions).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 5 * 60 * 1000, // matches backend cache TTL
  });
}

export function useMyAttendance(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendanceMy(subjectId!),
    queryFn: () => attendanceService.getMy(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 0,
    // Scans commit shortly after acceptance; also refresh changes made by staff or another device.
    refetchInterval: 15_000,
  });
}

export function useMyAllAttendance() {
  return useQuery({
    queryKey: qk.attendanceMyAll(),
    queryFn: () => attendanceService.getMyAll().then((r) => r.data.subjects),
    staleTime: 5 * 60 * 1000,
  });
}

export function useStudentStatsPaged(
  subjectId: number | null,
  page: number,
  limit: number,
  search: string | undefined,
  sortKey: SortKey,
  sortDir: SortDir,
  absenceThreshold: number,
) {
  return useQuery({
    queryKey: qk.attendanceStudentStats(subjectId!, page, limit, search, sortKey, sortDir, absenceThreshold),
    queryFn: () => attendanceService.getStudentStatsPaged(subjectId!, page, limit, search, sortKey, sortDir, absenceThreshold).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 2 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
}
