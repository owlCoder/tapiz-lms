import { useQuery } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";

export function useDepartmentUsage(facultyId: number | null) {
  const queryEnabled = facultyId != null;
  const queryId = facultyId ?? 0;
  return useQuery({
    queryKey: ["admin", "department-usage", queryId],
    queryFn: () => adminService.getFacultyDepartmentUsage(queryId),
    enabled: queryEnabled,
  });
}
