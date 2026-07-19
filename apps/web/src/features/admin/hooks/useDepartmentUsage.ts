import { useQuery } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";

export function useDepartmentUsage(facultyId: number | null) {
  return useQuery({
    queryKey: ["admin", "department-usage", facultyId],
    queryFn: () => adminService.getFacultyDepartmentUsage(facultyId!),
    enabled: facultyId != null,
  });
}
