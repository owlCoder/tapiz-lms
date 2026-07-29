import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  startRegistration, startAuthentication, browserSupportsWebAuthn,
} from "@simplewebauthn/browser";
import { authService, type PasskeyDto } from "@tapizlabs/sdk/auth";
import { qk } from "../../../shared/queryKeys";

/**
 * Passkey management (#155).
 *
 * The ceremony itself is driven by `@simplewebauthn/browser`, which wraps the raw
 * `navigator.credentials` API and handles the base64url encoding the server expects. Calling that
 * API directly would mean re-implementing the encoding on both sides, which is where passkey
 * integrations usually break.
 */
export function usePasskeys() {
  const supported = browserSupportsWebAuthn();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: qk.passkeys(),
    queryFn: () => authService.listPasskeys().then((r) => r.data),
    // A browser with no WebAuthn support has nothing to list, and the endpoint would only 401 or
    // return an empty array either way.
    enabled: supported,
    staleTime: 2 * 60 * 1000,
  });

  const passkeys: PasskeyDto[] = data ?? [];

  const refresh = useCallback(
    () => qc.invalidateQueries({ queryKey: qk.passkeys() }),
    [qc],
  );

  /**
   * Resolves to an error key rather than throwing, because the caller renders it as copy. A user
   * who dismisses the system prompt is the common case and must not surface as a failure.
   */
  const register = useCallback(async (label: string): Promise<string | null> => {
    if (busy) return null;
    setBusy(true);
    try {
      const begin = await authService.beginPasskeyRegistration();
      const credential = await startRegistration({ optionsJSON: begin.data as never });
      await authService.finishPasskeyRegistration(label, credential);
      await refresh();
      return null;
    } catch (err) {
      // The browser throws NotAllowedError both for an explicit cancel and for a timeout; neither
      // is worth an error banner, so both resolve silently.
      const name = (err as { name?: string })?.name;
      if (name === "NotAllowedError" || name === "AbortError") return null;
      if (name === "InvalidStateError") return "errAlreadyRegistered";
      return "errRegister";
    } finally {
      setBusy(false);
    }
  }, [busy, refresh]);

  const remove = useCallback(async (id: number): Promise<string | null> => {
    try {
      await authService.deletePasskey(id);
      await refresh();
      return null;
    } catch {
      return "errRemove";
    }
  }, [refresh]);

  return { passkeys, loading: isLoading, busy, supported, register, remove, refresh };
}

/**
 * Sign-in half of the ceremony. Deliberately a plain function rather than a hook: the login page
 * has no session yet and must not mount anything that calls the authenticated list endpoint.
 */
export async function signInWithPasskey(): Promise<
  { ok: true; data: Awaited<ReturnType<typeof authService.finishPasskeyLogin>>["data"] }
  | { ok: false; cancelled: boolean }
> {
  try {
    const begin = await authService.beginPasskeyLogin();
    const assertion = await startAuthentication({ optionsJSON: begin.data as never });
    const res = await authService.finishPasskeyLogin(begin.data.handle, assertion);
    return { ok: true, data: res.data };
  } catch (err) {
    const name = (err as { name?: string })?.name;
    return { ok: false, cancelled: name === "NotAllowedError" || name === "AbortError" };
  }
}

export function passkeySupported(): boolean {
  return browserSupportsWebAuthn();
}
