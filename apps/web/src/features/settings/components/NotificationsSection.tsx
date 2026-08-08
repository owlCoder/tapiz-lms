// Settings section for the automatic emails a user receives.
//
// Two audiences share this section because they share the digest, but they do not share a preference
// set: an assistant also has a per-session summary, a student has no per-session mail at all, and the
// two are served by different endpoints under different bearer roles. Managers and admins have no
// preferences endpoint (both contracts are role-scoped), so `SettingsPage` keeps the tab hidden for
// them rather than this component rendering an empty panel or provoking a 403.
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNamespace } from "../../../i18n/useNamespace";
import { Bell, Button, Calendar, ClipboardCheck, FormError, GraduationCap, Mail, OfficeHours, RefreshCw, Select, Switch, Table, WarningTriangle } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
// `DIGEST_CADENCES` comes from the SDK rather than being restated here: it is the same list the
// API validates against, so a fourth cadence added server-side surfaces in this dropdown by
// rebuilding the SDK instead of by someone remembering to edit a parallel array.
import { authService, DIGEST_CADENCES, type DigestCadence } from "@tapizlabs/sdk/auth";
import { notificationService } from "@tapizlabs/sdk/notifications";
import type { NotificationCategory, NotificationChannel, NotificationPreference } from "@tapizlabs/sdk/contracts";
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

const CATEGORIES: NotificationCategory[] = ["GENERAL", "GRADES", "ASSIGNMENTS", "OFFICE_HOURS", "EXAMS"];
const channelsForCategory = (): NotificationChannel[] => ["IN_APP", "EMAIL"];

function categoryIcon(category: NotificationCategory) {
  switch (category) {
    case "GRADES": return <Table size={16} />;
    case "ASSIGNMENTS": return <ClipboardCheck size={16} />;
    case "OFFICE_HOURS": return <OfficeHours size={16} />;
    case "EXAMS": return <GraduationCap size={16} />;
    default: return <Bell size={16} />;
  }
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
  const preferenceQueryKey = ["notifications", "preferences", user?.role];
  const { data: notificationPreferences = [], isLoading: preferencesLoading, isError: preferencesError, refetch: refetchPreferences } = useQuery({
    queryKey: preferenceQueryKey,
    queryFn: () => notificationService.getPreferences().then((response) => response.data.preferences),
    // The notification inbox, unread badge and category delivery pipeline are student-only API
    // contracts. Assistants configure the two email flows above; showing an IN_APP matrix to a
    // role with no bell made those controls misleading and most category rows had no consumer.
    enabled: !isAssistant,
  });
  const preferenceMutation = useMutation({
    mutationFn: (preferences: NotificationPreference[]) => notificationService.updatePreferences(preferences),
    onSuccess: (response) => qc.setQueryData(preferenceQueryKey, response.data.preferences),
    onMutate: async (preferences) => {
      await qc.cancelQueries({ queryKey: preferenceQueryKey });
      const previous = qc.getQueryData<NotificationPreference[]>(preferenceQueryKey);
      qc.setQueryData<NotificationPreference[]>(preferenceQueryKey, (current = []) => current.map((preference) =>
        preferences.find((next) => next.category === preference.category && next.channel === preference.channel) ?? preference,
      ));
      return { previous };
    },
    onError: (_error, _preferences, context) => {
      if (context?.previous) qc.setQueryData(preferenceQueryKey, context.previous);
    },
  });
  const enabled = (category: NotificationCategory, channel: NotificationChannel) =>
    notificationPreferences.find((preference) => preference.category === category && preference.channel === channel)?.enabled ?? true;
  const togglePreference = (category: NotificationCategory, channel: NotificationChannel, nextEnabled: boolean) => {
    preferenceMutation.mutate([{ category, channel, enabled: nextEnabled }]);
  };

  return (
    <div>
      {isLoading ? <SettingsPageSection title={t("notifications.title")} description={t("notifications.description")}><PageLoadingState size="compact" /></SettingsPageSection> : null}
      {isError ? <SettingsPageSection title={t("notifications.title")} description={t("notifications.description")}>
        <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/4 px-4 py-4" role="alert">
          <WarningTriangle size={18} className="shrink-0 text-warn" />
          <p className="min-w-0 flex-1 text-xs-plus text-txt-3">{t("notifications.loadError")}</p>
          <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={() => refetch()}>{t("notifications.retry")}</Button>
        </div>
      </SettingsPageSection> : null}
      {!isLoading && !isError ? <>
        <SettingsPageSection title={t("notifications.title")} description={t("notifications.description")}>
          <FormError message={mutation.isError ? t("notifications.updateError") : null} />
          <div className="settings-surface divide-y divide-border/50 overflow-hidden rounded-2xl border border-border/55 bg-ink-000/48 shadow-sm">
            {isAssistant ? <Row icon={<Mail size={16} />}>
              <Switch label={t("notifications.sessionSummary.label")} description={t("notifications.sessionSummary.description")} checked={data?.sessionSummaryEmailEnabled ?? false} disabled={mutation.isPending} onChange={(checked) => mutation.mutate({ sessionSummaryEmailEnabled: checked })} />
            </Row> : null}
            <Row icon={<Calendar size={16} />}>
              <label className="block text-sm font-semibold text-txt-1" htmlFor="digest-cadence">{t("notifications.digest.label")}</label>
              <p className="mt-1 text-xs-plus leading-relaxed text-txt-3">{t(`notifications.digest.hint.${cadence}`)}</p>
              <Select id="digest-cadence" className="mt-3 w-full sm:max-w-64" value={cadence} disabled={mutation.isPending} onChange={(event) => mutation.mutate({ digestCadence: event.target.value as DigestCadence })}>
                {DIGEST_CADENCES.map((c) => <option key={c} value={c}>{t(`notifications.digest.option.${c}`)}</option>)}
              </Select>
            </Row>
          </div>
        </SettingsPageSection>
        {!isAssistant ? <SettingsPageSection title={t("notifications.categories.title")} description={t("notifications.categories.description")}>
          {preferencesLoading ? <PageLoadingState size="compact" /> : preferencesError ? <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/4 px-4 py-4" role="alert">
            <WarningTriangle size={18} className="shrink-0 text-warn" />
            <p className="min-w-0 flex-1 text-xs-plus text-txt-3">{t("notifications.categories.loadError")}</p>
            <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={() => refetchPreferences()}>{t("notifications.retry")}</Button>
          </div> : <div className="settings-surface divide-y divide-border/50 overflow-hidden rounded-2xl border border-border/55 bg-ink-000/48 shadow-sm">
            {CATEGORIES.map((category) => <Row key={category} icon={categoryIcon(category)} compact category>
              <div className="min-w-0"><p className="text-sm font-semibold text-txt-1">{t(`notifications.categories.items.${category}.label`)}</p><p className="mt-1 text-xs-plus leading-relaxed text-txt-3">{t(`notifications.categories.items.${category}.description`)}</p></div>
              <div className="col-span-2 grid gap-2 sm:grid-cols-2 lg:col-auto">{channelsForCategory().map((channel) => <div key={channel} className="flex min-h-16 items-center gap-3 rounded-xl border border-border/45 bg-ink-000/35 px-3 py-2">
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-txt-2">{t(`notifications.categories.channels.${channel}.label`)}</p><p className="mt-0.5 text-xs leading-relaxed text-txt-4">{t(`notifications.categories.channels.${channel}.description`)}</p></div>
                <Switch className="ml-auto min-h-11" label={<span className="sr-only">{t(`notifications.categories.channels.${channel}.label`)}</span>} checked={enabled(category, channel)} disabled={preferenceMutation.isPending} onChange={(checked) => togglePreference(category, channel, checked)} />
              </div>)}</div>
            </Row>)}
          </div>}
          <FormError message={preferenceMutation.isError ? t("notifications.categories.updateError") : null} />
        </SettingsPageSection> : null}
      </> : null}
    </div>
  );
}

function Row({ icon, children, compact = false, category = false }: { icon: React.ReactNode; children: React.ReactNode; compact?: boolean; category?: boolean }) {
  return (
    <div className={`${category ? "grid grid-cols-[2rem_minmax(0,1fr)] items-start gap-3 lg:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)]" : "flex items-center gap-3"} px-4 transition-colors duration-150 hover:bg-ink-100/70 motion-reduce:transition-none ${compact ? "min-h-18 py-3" : "min-h-20 py-4"}`}>
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-300/9 text-primary-300">
        {icon}
      </span>
      <div className={category ? "contents" : "min-w-0 flex-1"}>{children}</div>
    </div>
  );
}
