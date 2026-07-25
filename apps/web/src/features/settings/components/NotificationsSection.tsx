// Settings section for assistants: toggle which automatic emails they receive.
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNamespace } from "../../../i18n/useNamespace";
import { Bell, Switch } from "@tapizlabs/ui";
import { Skeleton } from "@tapizlabs/ui";
import { authService } from "@tapizlabs/sdk/auth";
import { SettingsCard } from "./shared/SettingsCard";

interface EmailPreferences {
  sessionSummaryEmailEnabled: boolean;
  weeklyDigestEmailEnabled: boolean;
}

export function NotificationsSection() {
  const { t } = useNamespace("settings");
  const qc = useQueryClient();

  const { data, isLoading } = useQuery<EmailPreferences>({
    queryKey: ["auth", "assistant-email-preferences"],
    queryFn: () => authService.getAssistantEmailPreferences().then((r) => r.data),
  });

  const mutation = useMutation({
    mutationFn: (patch: Partial<EmailPreferences>) => authService.updateAssistantEmailPreferences(patch),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: ["auth", "assistant-email-preferences"] });
      const previous = qc.getQueryData<EmailPreferences>(["auth", "assistant-email-preferences"]);
      qc.setQueryData<EmailPreferences>(["auth", "assistant-email-preferences"], (p) => p ? { ...p, ...patch } : p);
      return { previous };
    },
    onError: (_err, _patch, context) => {
      if (context?.previous) qc.setQueryData(["auth", "assistant-email-preferences"], context.previous);
    },
  });

  return (
    <SettingsCard>
      <div className="mb-1 flex items-center gap-2.5">
        <span className="grid size-9 place-items-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300"><Bell size={16} /></span>
        <p className="font-display text-sm-plus font-bold text-txt-1">{t("notifications.title")}</p>
      </div>
      <p className="mb-3 text-xs text-txt-3">{t("notifications.description")}</p>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="rounded-xl border border-border/55 bg-ink-100/48 p-3.5">
            <Switch
              label={t("notifications.sessionSummary.label")}
              description={t("notifications.sessionSummary.description")}
              checked={data?.sessionSummaryEmailEnabled ?? false}
              disabled={mutation.isPending}
              onChange={(checked) => mutation.mutate({ sessionSummaryEmailEnabled: checked })}
            />
          </div>
          <div className="rounded-xl border border-border/55 bg-ink-100/48 p-3.5">
            <Switch
              label={t("notifications.weeklyDigest.label")}
              description={t("notifications.weeklyDigest.description")}
              checked={data?.weeklyDigestEmailEnabled ?? false}
              disabled={mutation.isPending}
              onChange={(checked) => mutation.mutate({ weeklyDigestEmailEnabled: checked })}
            />
          </div>
        </div>
      )}
    </SettingsCard>
  );
}
