import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiKeyService, type CreateApiKeyPayload } from "@tapizlabs/sdk/api-keys";

export function useApiKeys() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "api-keys"], queryFn: () => apiKeyService.list() });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin", "api-keys"] });
  return {
    ...query,
    create: useMutation({ mutationFn: (p: CreateApiKeyPayload) => apiKeyService.create(p), onSuccess: invalidate }),
    revoke: useMutation({ mutationFn: (id: number) => apiKeyService.revoke(id), onSuccess: invalidate }),
  };
}
