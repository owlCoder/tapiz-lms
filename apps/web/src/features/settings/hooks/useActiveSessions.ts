import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authService, type ActiveSessionDto } from "@tapizlabs/sdk/auth";
import { qk } from "../../../shared/queryKeys";

export function useActiveSessions() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: qk.activeSessions(),
    queryFn: () => authService.listActiveSessions().then((response) => response.data),
    staleTime: 60_000,
  });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: qk.activeSessions() });
  const revoke = useMutation({ mutationFn: (id: string) => authService.revokeActiveSession(id), onSuccess: invalidate });
  const revokeOthers = useMutation({ mutationFn: () => authService.revokeOtherActiveSessions(), onSuccess: invalidate });
  return { sessions: (query.data ?? []) as ActiveSessionDto[], loading: query.isLoading, error: query.isError, retry: query.refetch, revoke, revokeOthers };
}
