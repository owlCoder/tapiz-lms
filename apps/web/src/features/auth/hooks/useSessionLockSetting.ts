// The assistant's own inactivity lock (Settings > Security), stored in the database. The value is
// mirrored in localStorage per user so the lock check on a page refresh uses the chosen limit
// immediately, before the request returns; otherwise a 12 h choice would lock at the 30 min default.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authService } from "@tapizlabs/sdk/auth";

export const DEFAULT_IDLE_LOCK_MINUTES = 30;
export const IDLE_LOCK_PRESETS_MINUTES = [5, 10, 15, 30, 60, 120, 240, 480, 720] as const;

export interface SessionLockSetting {
  idleLockMinutes: number;
  minMinutes: number;
  maxMinutes: number;
}

const queryKey = ["auth", "assistant-session-lock"] as const;
const storageKey = (userId: number) => `idleLock:minutes:${userId}`;

export function readStoredIdleLockMinutes(userId: number): number | null {
  const stored = Number(localStorage.getItem(storageKey(userId)));
  return Number.isInteger(stored) && stored > 0 ? stored : null;
}

function storeIdleLockMinutes(userId: number, minutes: number): void {
  localStorage.setItem(storageKey(userId), String(minutes));
}

export function useSessionLockSetting(userId: number | undefined, enabled: boolean) {
  return useQuery<SessionLockSetting>({
    queryKey,
    enabled: enabled && userId !== undefined,
    queryFn: async () => {
      const { data } = await authService.getAssistantSessionLock();
      if (userId !== undefined) storeIdleLockMinutes(userId, data.idleLockMinutes);
      return data;
    },
    staleTime: 5 * 60_000,
  });
}

export function useUpdateSessionLockSetting(userId: number | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (minutes: number) => authService.updateAssistantSessionLock(minutes),
    // Optimistic with rollback, like the email preferences: the select springs back if it failed.
    onMutate: async (minutes) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<SessionLockSetting>(queryKey);
      qc.setQueryData<SessionLockSetting>(queryKey, (current) => current ? { ...current, idleLockMinutes: minutes } : current);
      return { previous };
    },
    onSuccess: (_response, minutes) => {
      if (userId !== undefined) storeIdleLockMinutes(userId, minutes);
    },
    onError: (_error, _minutes, context) => {
      if (context?.previous) qc.setQueryData(queryKey, context.previous);
    },
  });
}
