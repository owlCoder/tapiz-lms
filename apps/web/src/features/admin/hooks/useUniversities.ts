import { useQuery } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";
import type { University } from "../components/institutions/universityTypes";

export function useUniversities(enabled = true) {
  return useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data as University[]),
    enabled,
  });
}
