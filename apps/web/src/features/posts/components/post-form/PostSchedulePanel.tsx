import { useTranslation } from "react-i18next";
import { Checkbox, Switch } from "@tapizlabs/ui";

interface PostSchedulePanelProps {
  enabled:               boolean;
  onToggleEnabled:       () => void;
  publishAt:             string;
  setPublishAt:          (v: string) => void;
  expiresAt:             string;
  setExpiresAt:          (v: string) => void;
  notifyOnPublish:       boolean;
  setNotifyOnPublish:    (v: boolean) => void;
  publishToAllGroups:    boolean;
  setPublishToAllGroups: (v: boolean) => void;
  onClear:               () => void;
}

const inputCls = "w-full border border-border bg-ink-400 px-2 py-1 text-xs text-txt-1 outline-none focus:border-primary-300";

export function PostSchedulePanel({
  enabled,
  onToggleEnabled,
  publishAt,
  setPublishAt,
  expiresAt,
  setExpiresAt,
  notifyOnPublish,
  setNotifyOnPublish,
  publishToAllGroups,
  setPublishToAllGroups,
  onClear,
}: PostSchedulePanelProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex flex-col gap-2">
      <Switch checked={enabled} onChange={onToggleEnabled} label={t("posts.scheduleToggle")} />

      {enabled && (
        <div className="rounded-lg space-y-3 border border-border-hi bg-ink-300 p-3 text-sm">
          <p className="text-xs text-txt-4">{t("posts.scheduleHint")}</p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-txt-3">{t("posts.publishAtLabel")}</label>
              <input
                type="datetime-local"
                value={publishAt}
                onChange={(e) => setPublishAt(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-txt-3">{t("posts.expiresAtLabel")}</label>
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Checkbox
              size="sm"
              checked={notifyOnPublish}
              onChange={(e) => setNotifyOnPublish(e.target.checked)}
              label={t("posts.notifyOnPublish")}
            />
            <Checkbox
              size="sm"
              checked={publishToAllGroups}
              onChange={(e) => setPublishToAllGroups(e.target.checked)}
              label={t("posts.publishToAllGroups")}
            />
          </div>

          <button
            type="button"
            onClick={onClear}
            className="text-xs text-txt-3 underline"
          >
            {t("posts.clearSchedule")}
          </button>
        </div>
      )}
    </div>
  );
}
