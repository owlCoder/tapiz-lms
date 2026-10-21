import { useCallback, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { settingsService, type PersonalizationDto, type PersonalizationUpdate } from "@tapizlabs/sdk/settings";
import { useAuth } from "../../auth";
import { dashboardLayoutSchema } from "../dashboardLayout";
import { useUserPref } from "./useUserPref";

/**
 * The signed-in user's pinned pages and home layout, stored on their account so they follow the
 * user to every device. A local copy is shown until the request returns, so the menu and the home
 * page do not jump on a reload. Changes apply immediately and are saved in the background.
 */
const personalizationSchema = z.object({
  pinnedPages: z.array(z.string().min(1).max(200)).max(20).nullable(),
  homeLayout: dashboardLayoutSchema.nullable(),
});
const EMPTY: PersonalizationDto = { pinnedPages: null, homeLayout: null };
const saveKey = ["personalization", "save"] as const;

export function usePersonalization() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const queryKey = useMemo(() => ["personalization", user?.role, user?.sub] as const, [user?.role, user?.sub]);
  const [cached, setCached] = useUserPref("personalization", personalizationSchema, EMPTY);

  const query = useQuery({
    queryKey,
    enabled: !!user,
    queryFn: async () => (await settingsService.getPersonalization()).data,
    staleTime: 5 * 60_000,
  });

  const mutation = useMutation({
    mutationKey: saveKey,
    mutationFn: async (update: PersonalizationUpdate) => (await settingsService.updatePersonalization(update)).data,
    // Only the last of several quick changes may replace the optimistic value with the server's.
    onSuccess: (data) => {
      if (qc.isMutating({ mutationKey: saveKey }) <= 1) qc.setQueryData(queryKey, data);
    },
    onError: () => qc.invalidateQueries({ queryKey }),
  });

  const value = query.data ?? cached;

  useEffect(() => {
    if (query.data) setCached(query.data);
  }, [query.data, setCached]);

  const { mutate } = mutation;
  const save = useCallback((update: PersonalizationUpdate) => {
    const current = qc.getQueryData<PersonalizationDto>(queryKey) ?? value;
    qc.setQueryData(queryKey, { ...current, ...update });
    mutate(update);
  }, [qc, queryKey, value, mutate]);

  useLegacyPrefsMigration(query.data, save);

  return { value, save };
}

/**
 * Pins and home layouts used to live only in this browser. The first time the account has
 * nothing saved, the local choice is uploaded once; the local copy is removed afterwards.
 */
function useLegacyPrefsMigration(server: PersonalizationDto | undefined, save: (update: PersonalizationUpdate) => void) {
  const { user } = useAuth();
  useEffect(() => {
    if (!server || !user) return;
    const pinsKey = `tapiz:pref:pins:${user.role}:${user.sub}`;
    const layoutKey = `tapiz:pref:dashboard:${user.role}:${user.role}:${user.sub}`;
    const pins = readLegacy(pinsKey, personalizationSchema.shape.pinnedPages);
    const layout = readLegacy(layoutKey, dashboardLayoutSchema.nullable());
    if (pins === undefined && layout === undefined) return;
    const update: PersonalizationUpdate = {};
    if (pins && server.pinnedPages === null) update.pinnedPages = pins;
    if (layout && server.homeLayout === null) update.homeLayout = layout;
    localStorage.removeItem(pinsKey);
    localStorage.removeItem(layoutKey);
    if (update.pinnedPages !== undefined || update.homeLayout !== undefined) save(update);
  }, [server, user, save]);
}

/** `undefined` when nothing is stored, `null` when the entry is unreadable. */
function readLegacy<T>(key: string, schema: z.ZodType<T | null>): T | null | undefined {
  const raw = localStorage.getItem(key);
  if (raw === null) return undefined;
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
