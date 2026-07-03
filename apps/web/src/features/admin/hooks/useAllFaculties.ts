import { useQuery } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";
import { mapWithConcurrency } from "../../../utils/concurrency";
import type { Faculty, University } from "../components";

export function useAllFaculties() {
  return useQuery<Faculty[]>({
    queryKey: ["admin", "faculties-all"],
    queryFn: async () => {
      const univsRes = await adminService.getUniversities();
      const univs: University[] = univsRes.data;
      const results = await mapWithConcurrency(univs, 4, (u) => adminService.getFaculties(u.id).then((r) => r.data as Faculty[]));
      return results.flat();
    },
  });
}
