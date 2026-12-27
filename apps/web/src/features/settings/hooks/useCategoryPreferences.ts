import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationService } from "@tapizlabs/sdk/notifications";
import type { NotificationCategory, NotificationChannel, NotificationPreference } from "@tapizlabs/sdk/contracts";

/** What a student is told about, in the app and by email. */
export function useCategoryPreferences(role: string | undefined) {
  const qc = useQueryClient();
  const queryKey = ["notifications", "preferences", role];

  const query = useQuery({
    queryKey,
    queryFn: () => notificationService.getPreferences().then((response) => response.data.preferences),
  });
  const mutation = useMutation({
    mutationFn: (preferences: NotificationPreference[]) => notificationService.updatePreferences(preferences),
    onSuccess: (response) => qc.setQueryData(queryKey, response.data.preferences),
    onMutate: async (preferences) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<NotificationPreference[]>(queryKey);
      qc.setQueryData<NotificationPreference[]>(queryKey, (current = []) => current.map((preference) =>
        preferences.find((next) => next.category === preference.category && next.channel === preference.channel) ?? preference,
      ));
      return { previous };
    },
    onError: (_error, _preferences, context) => {
      if (context?.previous) qc.setQueryData(queryKey, context.previous);
    },
  });

  const enabled = (category: NotificationCategory, channel: NotificationChannel) =>
    query.data?.find((preference) => preference.category === category && preference.channel === channel)?.enabled ?? true;
  const set = (category: NotificationCategory, channel: NotificationChannel, next: boolean) =>
    mutation.mutate([{ category, channel, enabled: next }]);

  return { query, mutation, enabled, set };
}
