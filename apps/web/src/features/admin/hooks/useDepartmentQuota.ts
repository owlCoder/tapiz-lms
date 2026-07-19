import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";
import type { UpsertDepartmentQuotaPayload } from "@tapizlabs/sdk/contracts";

export function useDepartmentQuota(departmentId: number | null) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["admin", "department-quota", departmentId],
    queryFn: () => adminService.getDepartmentQuota(departmentId!),
    enabled: departmentId != null,
  });

  const upsert = useMutation({
    mutationFn: (payload: UpsertDepartmentQuotaPayload) => adminService.upsertDepartmentQuota(departmentId!, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "department-quota", departmentId] }),
  });

  return { ...query, upsert };
}
