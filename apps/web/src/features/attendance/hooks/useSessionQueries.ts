// React Query hooks for session and active-session data.
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { sessionService } from "@tapizlabs/sdk/resources/attendance/sessionService";
import { qk } from "../../../shared/queryKeys";
import { Session } from "../../../shared/models/Session";

export function useSessions(subjectId: number | null) {
  return useQuery({
    queryKey: qk.sessions(subjectId!),
    queryFn: () => sessionService.getAll(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 30 * 1000,
  });
}

export function useStudentSessions(subjectId: number | null) {
  return useQuery({
    queryKey: ["sessions", "student", subjectId],
    queryFn: () => sessionService.getForStudent(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 30 * 1000,
  });
}

export function useDeleteSession(subjectId: number | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: number) => sessionService.delete(sessionId),
    onSuccess: (_, sessionId) => {
      qc.setQueryData<Session[]>(
        qk.sessions(subjectId!),
        (prev = []) => prev.filter((s) => s.id !== sessionId)
      );
      if (subjectId) {
        qc.invalidateQueries({ queryKey: qk.attendanceStats(subjectId) });
        qc.invalidateQueries({ queryKey: qk.attendanceMatrix(subjectId) });
        qc.invalidateQueries({ queryKey: qk.attendances(subjectId) });
      }
    },
  });
}

export function useActiveSessions(subjectId: number | null) {
  return useQuery({
    queryKey: qk.sessionsActive(subjectId!),
    queryFn: () =>
      sessionService.getActive(subjectId!).then((r) =>
        // Filter expired sessions client-side so stale data never
        // shows expired cards while waiting for the next refetch.
        r.data.filter((q) => new Date(q.expiresAt).getTime() > Date.now()),
      ),
    enabled: subjectId !== null,
    staleTime: 5 * 1000,
    // Re-fetch every 5 s so expired cards disappear within 5 s of expiry.
    refetchInterval: 5 * 1000,
    refetchOnWindowFocus: true,
    // Keep filtered previous data visible until fresh data arrives.
    placeholderData: (prev) =>
      prev?.filter((q) => new Date(q.expiresAt).getTime() > Date.now()),
  });
}
