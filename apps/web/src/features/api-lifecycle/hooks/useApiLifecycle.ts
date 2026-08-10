import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiLifecycleService, type ApiChangeSubscriptionInput, type ApiContractChangeInput, type ApiContractScope, type ApiContractVersionInput, type ApiContractVersionPatch } from "@tapizlabs/sdk/api-lifecycle";

export function useApiLifecycle(scope?: ApiContractScope) {
  const qc = useQueryClient();
  const versions = useQuery({ queryKey: ["api-lifecycle", "versions"], queryFn: () => apiLifecycleService.listVersions() });
  const detailedVersions = useQuery({
    queryKey: ["api-lifecycle", "version-details", versions.data?.map((version) => version.id)],
    queryFn: async () => Promise.all((versions.data ?? []).map((version) => apiLifecycleService.getVersion(version.id))),
    enabled: versions.isSuccess,
  });
  const subscriptions = useQuery({ queryKey: ["api-lifecycle", "subscriptions", scope], queryFn: () => apiLifecycleService.listSubscriptions(scope!), enabled: Boolean(scope?.facultyId || scope?.universityId) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["api-lifecycle"] });
  return {
    ...versions,
    data: detailedVersions.data ?? versions.data,
    isLoading: versions.isLoading || detailedVersions.isLoading,
    isError: versions.isError || detailedVersions.isError,
    subscriptions,
    create: useMutation({ mutationFn: (input: ApiContractVersionInput) => apiLifecycleService.createVersion(input), onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, input }: { id: number; input: ApiContractVersionPatch }) => apiLifecycleService.updateVersion(id, input), onSuccess: invalidate }),
    addChange: useMutation({ mutationFn: ({ id, input }: { id: number; input: ApiContractChangeInput }) => apiLifecycleService.addChange(id, input), onSuccess: invalidate }),
    updateSubscription: useMutation({ mutationFn: ({ scope: targetScope, input }: { scope: ApiContractScope; input: ApiChangeSubscriptionInput }) => apiLifecycleService.upsertSubscription(targetScope, input), onSuccess: invalidate }),
  };
}
