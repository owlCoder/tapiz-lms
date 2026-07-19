import { useQuery } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";
import type { Faculty } from "../components";

export function useFacultiesByUniversity(universityId: number | null | undefined) {
  return useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", universityId],
    queryFn: () => adminService.getFaculties(universityId!).then((r) => r.data as Faculty[]),
    enabled: universityId != null,
  });
}
