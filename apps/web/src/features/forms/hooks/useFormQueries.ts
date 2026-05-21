// React Query hooks for forms and responses.
import { useQuery } from "@tanstack/react-query";
import { formService } from "../services/formService";
import { qk } from "../../../shared/queryKeys";

export function useForms() {
  return useQuery({
    queryKey: qk.forms(),
    queryFn: () => formService.list().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });
}
