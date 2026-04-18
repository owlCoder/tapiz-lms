// React Query hooks for forms and responses.
import { useQuery } from "@tanstack/react-query";
import { formService } from "../../services/formService";
import { qk } from "../queryKeys";

export function useForms() {
  return useQuery({
    queryKey: qk.forms(),
    queryFn: () => formService.list().then((r) => r.data),
  });
}

export function useForm(id: number | null) {
  return useQuery({
    queryKey: qk.form(id!),
    queryFn: () => formService.get(id!).then((r) => r.data),
    enabled: id !== null,
  });
}

export function useFormResponses(id: number | null) {
  return useQuery({
    queryKey: qk.formResponses(id!),
    queryFn: () => formService.getResponses(id!).then((r) => r.data),
    enabled: id !== null,
  });
}

export function usePublicForm(token: string | undefined) {
  return useQuery({
    queryKey: qk.formPublic(token!),
    queryFn: () => formService.getPublic(token!).then((r) => r.data),
    enabled: !!token,
    staleTime: 5 * 60 * 1000,
  });
}
