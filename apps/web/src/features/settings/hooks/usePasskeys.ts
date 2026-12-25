import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  startRegistration, browserSupportsWebAuthn,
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
/**
 * Below this, a NotAllowedError is a dismissal the user meant; above it, the prompt was open long
 * enough that something went wrong and staying silent would look like the app ignored them.
 */
const CANCEL_GRACE_MS = 2500;

export function usePasskeys() {
  const supported = browserSupportsWebAuthn();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  const { data, isLoading, isError } = useQuery({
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
   * Resolves to an error key rather than throwing, because the caller renders it as copy.
   *
   * `NotAllowedError` covers three very different outcomes that the browser refuses to tell
   * apart: the user dismissed the prompt, the ceremony timed out, or a cross-device (hybrid)
   * exchange with a phone failed after the QR code was scanned. Treating all three as a silent
   * success leaves the common phone case looking like nothing happened, so only a fast dismissal
   * stays silent and anything slower reports a timeout the user can act on.
   */
  const register = useCallback(async (label: string): Promise<string | null> => {
    if (busy) return null;
    setBusy(true);
    const startedAt = Date.now();
    try {
      const begin = await authService.beginPasskeyRegistration();
      const credential = await startRegistration({ optionsJSON: begin.data as never });
      await authService.finishPasskeyRegistration(label, credential);
      await refresh();
      return null;
    } catch (err) {
      const name = (err as { name?: string })?.name;
      if (name === "InvalidStateError") return "errAlreadyRegistered";
      if (name === "NotAllowedError" || name === "AbortError") {
        // A deliberate dismissal comes back almost immediately; a scanned QR that never completed
        // has the user away at their phone for far longer.
        return Date.now() - startedAt < CANCEL_GRACE_MS ? null : "errTimedOut";
      }
      if (name === "SecurityError") return "errSecurity";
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

  return { passkeys, loading: isLoading, error: isError, busy, supported, register, remove, refresh };
}

export function passkeySupported(): boolean {
  return browserSupportsWebAuthn();
}
