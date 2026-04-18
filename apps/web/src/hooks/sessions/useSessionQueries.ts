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
    queryFn: () => sessionService.getActive(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 15 * 1000,
    refetchInterval: 30 * 1000,
  });
}
