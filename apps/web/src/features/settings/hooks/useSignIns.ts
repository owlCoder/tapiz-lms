import { useQuery } from "@tanstack/react-query";
import { authService, type SignInEventDto } from "@tapizlabs/sdk/auth";
import { qk } from "../../../shared/queryKeys";

/**
 * Sign-in history for the current account (#159).
 *
 * Scoped to the caller's token by the endpoint itself; there is no account parameter to pass.
 */
export function useSignIns() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: qk.signIns(),
    queryFn: () => authService.listSignIns().then((r) => r.data),
    // Sign-ins are appended on login, so a short window is enough and this sits behind a row the
    // user has to open.
    staleTime: 2 * 60 * 1000,
  });

  const signIns: SignInEventDto[] = data ?? [];
  return { signIns, loading: isLoading, error: isError, retry: refetch };
}
