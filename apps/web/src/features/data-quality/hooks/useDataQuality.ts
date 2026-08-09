import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { dataQualityService, type DataQualityScope } from "@tapizlabs/sdk/data-quality";

export function useDataQuality(scope: DataQualityScope) {
  const qc = useQueryClient();
  const exceptions = useQuery({ queryKey: ["data-quality", "exceptions", scope], queryFn: () => dataQualityService.listExceptions(scope), enabled: Boolean(scope.facultyId || scope.universityId) });
  const runs = useQuery({ queryKey: ["data-quality", "runs", scope], queryFn: () => dataQualityService.listRuns(scope), enabled: Boolean(scope.facultyId || scope.universityId) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["data-quality"] });
  return {
    exceptions,
    runs,
    run: useMutation({ mutationFn: () => dataQualityService.run(scope), onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, input }: { id: number; input: { status: "acknowledged" | "resolved" | "ignored"; resolutionNote?: string | null } }) => dataQualityService.updateException(id, scope, input), onSuccess: invalidate }),
    reopen: useMutation({ mutationFn: (id: number) => dataQualityService.reopenException(id, scope), onSuccess: invalidate }),
  };
}
