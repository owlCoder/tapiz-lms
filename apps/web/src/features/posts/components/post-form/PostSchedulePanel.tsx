import { useTranslation } from "react-i18next";
import { Button, Switch, X } from "@tapizlabs/ui";
import { POST_LABEL_CLASSNAME } from "./constants";
import { DateTimeField } from "../../../../shared/components/ui/date/DateTimeField";

interface PostSchedulePanelProps {
  enabled: boolean;
  onToggleEnabled: () => void;
  publishAt: string;
  setPublishAt: (value: string) => void;
  expiresAt: string;
  setExpiresAt: (value: string) => void;
  notifyOnPublish: boolean;
  setNotifyOnPublish: (value: boolean) => void;
  publishToAllGroups: boolean;
  setPublishToAllGroups: (value: boolean) => void;
  onClear: () => void;
}

export function PostSchedulePanel({
  enabled, onToggleEnabled, publishAt, setPublishAt, expiresAt, setExpiresAt,
  notifyOnPublish, setNotifyOnPublish, publishToAllGroups, setPublishToAllGroups, onClear,
}: PostSchedulePanelProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex flex-col gap-3">
      <Switch checked={enabled} onChange={onToggleEnabled} label={t("posts.scheduleToggle")} description={t("posts.scheduleHint")} />

      {enabled && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className={POST_LABEL_CLASSNAME}>{t("posts.publishAtLabel")}</span>
              <DateTimeField value={publishAt} onChange={setPublishAt} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={POST_LABEL_CLASSNAME}>{t("posts.expiresAtLabel")}</span>
              <DateTimeField value={expiresAt} onChange={setExpiresAt} defaultTime="23:59" />
            </label>
          </div>
          <Switch checked={notifyOnPublish} onChange={() => setNotifyOnPublish(!notifyOnPublish)} label={t("posts.notifyOnPublish")} />
          <Switch checked={publishToAllGroups} onChange={() => setPublishToAllGroups(!publishToAllGroups)} label={t("posts.publishToAllGroups")} />
          <Button type="button" variant="ghost" size="sm" className="self-start" icon={<X size={14} />} onClick={onClear}>
            {t("posts.clearSchedule")}
          </Button>
        </>
      )}
    </div>
  );
}
