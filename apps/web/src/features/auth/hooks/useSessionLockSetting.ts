// The assistant's own inactivity lock (Settings > Security), stored in the database. The value is
// mirrored in localStorage per user so the lock check on a page refresh uses the chosen limit.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authService } from "@tapizlabs/sdk/auth";

export const IDLE_LOCK_DISABLED_MINUTES = 0;
export const IDLE_LOCK_PRESETS_MINUTES = [5, 10, 15, 30, 60, 120, 240, 480] as const;

export interface SessionLockSetting {
  idleLockMinutes: number;
  minMinutes: number;
  maxMinutes: number;
}

const sessionLockQueryKey = (userId: number | undefined) => ["auth", "assistant-session-lock", userId] as const;
// Ignore the cached timeout from before existing accounts were reset to off.
const storageKey = (userId: number) => `idleLock:setting:${userId}`;

export function readStoredIdleLockMinutes(userId: number): number | null {
  const value = localStorage.getItem(storageKey(userId));
  if (value === null) return null;
  const stored = Number(value);
  return Number.isInteger(stored) && stored >= 0 ? stored : null;
}

function storeIdleLockMinutes(userId: number, minutes: number): void {
  localStorage.setItem(storageKey(userId), String(minutes));
}

export function useSessionLockSetting(userId: number | undefined, enabled: boolean) {
  return useQuery<SessionLockSetting>({
    queryKey: sessionLockQueryKey(userId),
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
  const queryKey = sessionLockQueryKey(userId);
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
