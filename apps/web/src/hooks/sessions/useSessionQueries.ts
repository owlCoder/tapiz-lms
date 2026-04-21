// React Query hooks for session and active-session data.
import { useQuery } from "@tanstack/react-query";
import { sessionService } from "../../services/sessionService";
import { qk } from "../queryKeys";

export function useSessions(subjectId: number | null) {
  return useQuery({
    queryKey: qk.sessions(subjectId!),
    queryFn: () => sessionService.getAll(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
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
