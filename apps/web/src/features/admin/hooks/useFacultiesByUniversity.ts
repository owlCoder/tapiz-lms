import { useQuery } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";
import type { Faculty } from "../components";

export function useFacultiesByUniversity(universityId: number | null | undefined) {
  const queryEnabled = universityId != null;
  const queryId = universityId ?? 0;
  return useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", queryId],
    queryFn: () => adminService.getFaculties(queryId).then((r) => r.data as Faculty[]),
    enabled: queryEnabled,
  });
}
