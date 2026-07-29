// Settings section for assistants: toggle which automatic emails they receive.
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNamespace } from "../../../i18n/useNamespace";
import { Button, Calendar, Mail, RefreshCw, Switch, WarningTriangle } from "@tapizlabs/ui";
import { Skeleton } from "@tapizlabs/ui";
import { authService } from "@tapizlabs/sdk/auth";
import { SettingsPageSection } from "./shared/SettingsPageSection";

interface EmailPreferences {
  sessionSummaryEmailEnabled: boolean;
  weeklyDigestEmailEnabled: boolean;
}

export function NotificationsSection() {
  const { t } = useNamespace("settings");
  const qc = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery<EmailPreferences>({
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
    <div>
      <SettingsPageSection title={t("notifications.title")} description={t("notifications.description")}>
      {isLoading ? (
        <div className="space-y-2" aria-busy="true">
          <Skeleton className="h-18 w-full rounded-2xl" />
          <Skeleton className="h-18 w-full rounded-2xl" />
        </div>
      ) : isError ? (
        <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/4 px-4 py-4" role="alert">
          <WarningTriangle size={18} className="shrink-0 text-warn" />
          <p className="min-w-0 flex-1 text-xs-plus text-txt-3">{t("notifications.loadError")}</p>
          <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={() => refetch()}>
            {t("notifications.retry")}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {mutation.isError ? (
            <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/5 px-4 py-3" role="alert">
              <WarningTriangle size={17} className="shrink-0 text-warn" />
              <p className="text-xs-plus leading-relaxed text-txt-2">
                {t("notifications.updateError", { defaultValue: "Podešavanje nije sačuvano. Prethodna vrednost je vraćena." })}
              </p>
            </div>
          ) : null}
          <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border-hi bg-ink-000/55 shadow-sm">
          <div className="flex min-h-20 items-start gap-3 px-4 py-4 transition-colors duration-150 hover:bg-ink-100/70 motion-reduce:transition-none">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-300/9 text-primary-300"><Mail size={16} /></span>
            <div className="min-w-0 flex-1"><Switch
                label={t("notifications.sessionSummary.label")}
                description={t("notifications.sessionSummary.description")}
                checked={data?.sessionSummaryEmailEnabled ?? false}
                disabled={mutation.isPending}
                onChange={(checked) => mutation.mutate({ sessionSummaryEmailEnabled: checked })}
              /></div>
          </div>
          <div className="flex min-h-20 items-start gap-3 px-4 py-4 transition-colors duration-150 hover:bg-ink-100/70 motion-reduce:transition-none">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-300/9 text-primary-300"><Calendar size={16} /></span>
            <div className="min-w-0 flex-1"><Switch
                label={t("notifications.weeklyDigest.label")}
                description={t("notifications.weeklyDigest.description")}
                checked={data?.weeklyDigestEmailEnabled ?? false}
                disabled={mutation.isPending}
                onChange={(checked) => mutation.mutate({ weeklyDigestEmailEnabled: checked })}
              /></div>
          </div>
          </div>
        </div>
      )}
      </SettingsPageSection>
    </div>
  );
}
