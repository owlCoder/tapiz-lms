import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { oauthService } from "@tapizlabs/sdk/oauth";

const connectionsKey = ["oauth", "connections"] as const;

export function useOAuthConnections() {
  return useQuery({
    queryKey: connectionsKey,
    queryFn: () => oauthService.listConnections().then((r) => r.data),
  });
}

export function useRevokeOAuthConnection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => oauthService.revokeConnection(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: connectionsKey }),
  });
}
