import { Bell, FormError, Select, Switch } from "@tapizlabs/ui";
// The same list the API validates against, so a new cadence surfaces here by rebuilding the SDK.
import { DIGEST_CADENCES, type DigestCadence } from "@tapizlabs/sdk/auth";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { useAuth } from "../../../auth";
import { useEmailPreferences } from "../../hooks/useEmailPreferences";
import { SettingLine } from "../shared/SettingLine";
import { SettingsBlock } from "../shared/SettingsBlock";
import { SettingsError } from "../shared/SettingsError";
import { CategoryMatrix } from "./CategoryMatrix";

/**
 * The automatic emails of an assistant or a student. Managers and admins have no preferences
 * endpoint, so the page leaves this block out for them.
 */
export function NotificationsBlock() {
  const { t } = useNamespace("settings");
  const { user } = useAuth();
  const isAssistant = user?.role === "assistant";
  const { query, mutation } = useEmailPreferences(isAssistant);
  const cadence = query.data?.digestCadence ?? "off";

  return (
    <SettingsBlock help="notifications" icon={<Bell size={16} />} title={t("nav.notifications")}>
      {query.isLoading ? <PageLoadingState size="compact" /> : query.isError ? (
        <SettingsError message={t("notifications.loadError")} retryLabel={t("notifications.retry")} onRetry={() => { void query.refetch(); }} />
      ) : (
        <>
          {isAssistant ? (
            <SettingLine label={t("notifications.sessionSummary.label")} hint={t("notifications.sessionSummary.description")}>
              <Switch label={<span className="sr-only">{t("notifications.sessionSummary.label")}</span>} checked={query.data?.sessionSummaryEmailEnabled ?? false} disabled={mutation.isPending} onChange={(checked) => mutation.mutate({ sessionSummaryEmailEnabled: checked })} />
            </SettingLine>
          ) : null}
          <SettingLine label={t("notifications.digest.label")} hint={t(`notifications.digest.hint.${cadence}`)}>
            <div className="w-36">
              <Select aria-label={t("notifications.digest.label")} value={cadence} disabled={mutation.isPending} onChange={(event) => mutation.mutate({ digestCadence: event.target.value as DigestCadence })}>
                {DIGEST_CADENCES.map((value) => <option key={value} value={value}>{t(`notifications.digest.option.${value}`)}</option>)}
              </Select>
            </div>
          </SettingLine>
          <FormError message={mutation.isError ? t("notifications.updateError") : null} />
        </>
      )}
      {/* Assistants have no notification inbox, so only students choose per kind of news. */}
      {isAssistant ? null : <CategoryMatrix role={user?.role} />}
    </SettingsBlock>
  );
}
