// Settings section for the automatic emails a user receives.
//
// Two audiences share this section because they share the digest, but they do not share a preference
// set: an assistant also has a per-session summary, a student has no per-session mail at all, and the
// two are served by different endpoints under different bearer roles. Managers and admins have no
// preferences endpoint (both contracts are role-scoped), so `SettingsPage` keeps the tab hidden for
// them rather than this component rendering an empty panel or provoking a 403.
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNamespace } from "../../../i18n/useNamespace";
import { Button, Calendar, Mail, RefreshCw, Select, Skeleton, Switch, WarningTriangle } from "@tapizlabs/ui";
// `DIGEST_CADENCES` comes from the SDK rather than being restated here: it is the same list the
// API validates against, so a fourth cadence added server-side surfaces in this dropdown by
// rebuilding the SDK instead of by someone remembering to edit a parallel array.
import { authService, DIGEST_CADENCES, type DigestCadence } from "@tapizlabs/sdk/auth";
import { useAuth } from "../../auth";
import { SettingsPageSection } from "./shared/SettingsPageSection";

/**
 * The union of both audiences' preferences. `sessionSummaryEmailEnabled` is simply absent for a
 * student, which is what lets one query, one mutation and one render path serve both: the
 * difference between the audiences is which endpoint answers and which rows appear, not how any of
 * it behaves.
 */
interface EmailPreferences {
  digestCadence: DigestCadence;
  sessionSummaryEmailEnabled?: boolean;
}

export function NotificationsSection() {
  const { t } = useNamespace("settings");
  const { user } = useAuth();
  const isAssistant = user?.role === "assistant";
  const qc = useQueryClient();

  const queryKey = ["auth", isAssistant ? "assistant-email-preferences" : "student-email-preferences"];

  const { data, isLoading, isError, refetch } = useQuery<EmailPreferences>({
    queryKey,
    queryFn: () =>
      (isAssistant
        ? authService.getAssistantEmailPreferences()
        : authService.getStudentEmailPreferences()
      ).then((r) => r.data),
  });

  const mutation = useMutation({
    mutationFn: (patch: Partial<EmailPreferences>) =>
      isAssistant
        ? authService.updateAssistantEmailPreferences(patch)
        // A student has no session summary to send, and the endpoint would reject the extra key.
        : authService.updateStudentEmailPreferences({ digestCadence: patch.digestCadence }),
    // Optimistic, with the previous value restored on failure: a toggle that visibly springs back
    // is how the user learns the change did not take, alongside the banner below.
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<EmailPreferences>(queryKey);
      qc.setQueryData<EmailPreferences>(queryKey, (p) => (p ? { ...p, ...patch } : p));
      return { previous };
    },
    onError: (_err, _patch, context) => {
      if (context?.previous) qc.setQueryData(queryKey, context.previous);
    },
  });

  const cadence = data?.digestCadence ?? "off";

  return (
    <div>
      <SettingsPageSection title={t("notifications.title")} description={t("notifications.description")}>
        {isLoading ? (
          <div className="space-y-2" aria-busy="true">
            <Skeleton className="h-18 w-full rounded-2xl" />
            {isAssistant ? <Skeleton className="h-18 w-full rounded-2xl" /> : null}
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
                <p className="text-xs-plus leading-relaxed text-txt-2">{t("notifications.updateError")}</p>
              </div>
            ) : null}
            <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border-hi bg-ink-000/55 shadow-sm">
              {isAssistant ? (
                <Row icon={<Mail size={16} />}>
                  <Switch
                    label={t("notifications.sessionSummary.label")}
                    description={t("notifications.sessionSummary.description")}
                    checked={data?.sessionSummaryEmailEnabled ?? false}
                    disabled={mutation.isPending}
                    onChange={(checked) => mutation.mutate({ sessionSummaryEmailEnabled: checked })}
                  />
                </Row>
              ) : null}
              <Row icon={<Calendar size={16} />}>
                <label className="block text-sm font-semibold text-txt-1" htmlFor="digest-cadence">
                  {t("notifications.digest.label")}
                </label>
                <p className="mt-1 text-xs-plus leading-relaxed text-txt-3">
                  {t(`notifications.digest.hint.${cadence}`)}
                </p>
                <Select
                  id="digest-cadence"
                  className="mt-3 w-full sm:max-w-64"
                  value={cadence}
                  disabled={mutation.isPending}
                  // Only `digestCadence` is sent. The API still accepts the superseded
                  // `weeklyDigestEmailEnabled` boolean and keeps the two in sync on its side, and a
                  // three-state value cannot round-trip through a boolean without losing "daily".
                  onChange={(event) => mutation.mutate({ digestCadence: event.target.value as DigestCadence })}
                >
                  {DIGEST_CADENCES.map((c) => (
                    <option key={c} value={c}>
                      {t(`notifications.digest.option.${c}`)}
                    </option>
                  ))}
                </Select>
              </Row>
            </div>
          </div>
        )}
      </SettingsPageSection>
    </div>
  );
}

function Row({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-20 items-start gap-3 px-4 py-4 transition-colors duration-150 hover:bg-ink-100/70 motion-reduce:transition-none">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-300/9 text-primary-300">
        {icon}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
