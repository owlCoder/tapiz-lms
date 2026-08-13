import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";
import type { UpsertDepartmentQuotaPayload } from "@tapizlabs/sdk/contracts";

export function useDepartmentQuota(departmentId: number | null) {
  const queryEnabled = departmentId != null;
  const queryId = departmentId ?? 0;
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["admin", "department-quota", queryId],
    queryFn: () => adminService.getDepartmentQuota(queryId),
    enabled: queryEnabled,
  });

  const upsert = useMutation({
    mutationFn: (payload: UpsertDepartmentQuotaPayload) => {
      if (!queryEnabled) throw new Error("Department is required before updating its quota");
      return adminService.upsertDepartmentQuota(queryId, payload);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "department-quota", queryId] }),
  });

  return { ...query, upsert };
}
