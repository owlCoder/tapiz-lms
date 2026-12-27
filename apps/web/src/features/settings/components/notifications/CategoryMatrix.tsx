import { FormError, Switch } from "@tapizlabs/ui";
import type { NotificationCategory, NotificationChannel } from "@tapizlabs/sdk/contracts";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { useCategoryPreferences } from "../../hooks/useCategoryPreferences";
import { SettingsError } from "../shared/SettingsError";

const CATEGORIES: NotificationCategory[] = ["GENERAL", "GRADES", "ASSIGNMENTS", "OFFICE_HOURS", "EXAMS"];
const CHANNELS: NotificationChannel[] = ["IN_APP", "EMAIL"];

/** One row per kind of news, one switch per way of hearing it. */
export function CategoryMatrix({ role }: { role: string | undefined }) {
  const { t } = useNamespace("settings");
  const { query, mutation, enabled, set } = useCategoryPreferences(role);

  if (query.isLoading) return <PageLoadingState size="compact" />;
  if (query.isError) return <SettingsError message={t("notifications.categories.loadError")} retryLabel={t("notifications.retry")} onRetry={() => { void query.refetch(); }} />;

  return (
    <div className="border-t border-(--tapiz-card-border) py-2">
      <table className="w-full">
        <thead>
          <tr className="text-xs font-semibold text-txt-3">
            <th className="py-1 text-left font-semibold">{t("notifications.categories.title")}</th>
            {CHANNELS.map((channel) => <th key={channel} className="w-20 py-1 text-center font-semibold">{t(`notifications.categories.channels.${channel}.label`)}</th>)}
          </tr>
        </thead>
        <tbody>
          {CATEGORIES.map((category) => (
            <tr key={category}>
              <th scope="row" className="py-1.5 text-left text-sm font-semibold text-txt-1" title={t(`notifications.categories.items.${category}.description`)}>
                {t(`notifications.categories.items.${category}.label`)}
              </th>
              {CHANNELS.map((channel) => (
                <td key={channel} className="py-1.5 text-center">
                  <Switch
                    className="justify-center"
                    label={<span className="sr-only">{`${t(`notifications.categories.items.${category}.label`)}: ${t(`notifications.categories.channels.${channel}.label`)}`}</span>}
                    checked={enabled(category, channel)}
                    disabled={mutation.isPending}
                    onChange={(checked) => set(category, channel, checked)}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <FormError message={mutation.isError ? t("notifications.categories.updateError") : null} />
    </div>
  );
}
