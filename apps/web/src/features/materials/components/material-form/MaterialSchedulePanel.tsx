import { Button, Switch, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { DateTimeField } from "../../../../shared/components/ui/date/DateTimeField";

interface MaterialSchedulePanelProps {
  publishAt: string;
  setPublishAt: (value: string) => void;
  expiresAt: string;
  setExpiresAt: (value: string) => void;
  notifyOnPublish: boolean;
  setNotifyOnPublish: (value: boolean) => void;
  onClear: () => void;
}

export function MaterialSchedulePanel({
  publishAt,
  setPublishAt,
  expiresAt,
  setExpiresAt,
  notifyOnPublish,
  setNotifyOnPublish,
  onClear,
}: MaterialSchedulePanelProps) {
  const { t } = useNamespace("subjects");

  return (
    <div role="group" aria-label={t("materials.scheduleTitle")} className="space-y-3 border-t border-(--tapiz-card-border) pt-4">
      <div>
        <p className="text-sm font-semibold text-txt-1">{t("materials.scheduleTitle")}</p>
        <p className="text-xs text-txt-4">{t("materials.scheduleHint")}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="label">{t("materials.publishAtLabel")}</span>
          <DateTimeField value={publishAt} onChange={setPublishAt} />
        </label>
        <label className="block">
          <span className="label">{t("materials.expiresAtLabel")}</span>
          <DateTimeField value={expiresAt} onChange={setExpiresAt} defaultTime="23:59" />
        </label>
      </div>

      <Switch checked={notifyOnPublish} onChange={setNotifyOnPublish} label={t("materials.notifyOnPublish")} />

      {(publishAt || expiresAt || notifyOnPublish) && (
        <Button variant="ghost" size="sm" icon={<X size={14} />} onClick={onClear}>{t("materials.clearSchedule")}</Button>
      )}
    </div>
  );
}
