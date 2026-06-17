import { useTranslation } from "react-i18next";
import { PostEditor } from "../../../../posts/components/PostEditor";
import * as Icon from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { ACTIVITY_TYPES } from "./constants";
import type { ActivityFormMode, ActivityFormState } from "./types";

interface PracticalActivityFormProps {
  /** Controls the SidePanel open/close (drives the slide animation). */
  isOpen: boolean;
  mode: ActivityFormMode;
  form: ActivityFormState;
  isPending: boolean;
  canSubmit: boolean;
  onChange: (next: ActivityFormState) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

const labelClassName = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3";
const inputClassName = "w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300";

export function PracticalActivityForm({
  isOpen,
  mode,
  form,
  isPending,
  canSubmit,
  onChange,
  onCancel,
  onSubmit,
}: PracticalActivityFormProps) {
  const { t } = useTranslation("knowledge");

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onCancel}
      title={mode === "edit" ? t("practical.editTitle") : t("practical.newTitle")}
      width="md"
      icon={mode === "edit" ? <Icon.Edit size={18} className="text-primary-300" /> : <Icon.Plus size={18} className="text-primary-300" />}
      closeLabel={t("practical.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            fullWidth
            icon={<Icon.Check size={14} />}
            disabled={!canSubmit}
            loading={isPending}
            onClick={onSubmit}
          >
            {mode === "edit" ? t("practical.saveChanges") : t("practical.createActivity")}
          </Button>
          <Button variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={onCancel} disabled={isPending}>
            {t("practical.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <label className={labelClassName}>{t("practical.nameLabel")}</label>
          <input
            autoFocus
            value={form.title}
            onChange={(event) => onChange({ ...form, title: event.target.value })}
            className={inputClassName}
            placeholder={t("practical.namePlaceholder")}
          />
        </div>

        <div>
          <label className={labelClassName}>{t("practical.typeLabel")}</label>
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_TYPES.map((activityType) => {
              const isActive = form.activityType === activityType;
              return (
                <button
                  key={activityType}
                  type="button"
                  onClick={() => onChange({ ...form, activityType })}
                  className={`border px-2.5 py-1 text-xs ${
                    isActive
                      ? "border-primary-300 bg-primary-300/10 text-primary-300"
                      : "border-border-hi bg-ink-400 text-txt-3"
                  }`}
                >
                  {activityType}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className={labelClassName}>{t("practical.descLabel")}</label>
          <PostEditor
            content={form.description}
            onChange={(description) => onChange({ ...form, description })}
            placeholder={t("practical.descPlaceholder")}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClassName}>{t("practical.visibleFrom")}</label>
            <input
              type="datetime-local"
              value={form.visibleFrom}
              onChange={(event) => onChange({ ...form, visibleFrom: event.target.value })}
              className={inputClassName}
            />
          </div>
          <div>
            <label className={labelClassName}>{t("practical.uploadFrom")}</label>
            <input
              type="datetime-local"
              value={form.uploadsOpenAt}
              onChange={(event) => onChange({ ...form, uploadsOpenAt: event.target.value })}
              className={inputClassName}
            />
          </div>
          <div>
            <label className={labelClassName}>{t("practical.uploadUntil")}</label>
            <input
              type="datetime-local"
              value={form.uploadsCloseAt}
              onChange={(event) => onChange({ ...form, uploadsCloseAt: event.target.value })}
              className={inputClassName}
            />
          </div>
          <div>
            <label className={labelClassName}>{t("practical.maxFileSize")}</label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.maxFileSizeMb}
              onChange={(event) => onChange({ ...form, maxFileSizeMb: event.target.value })}
              className={inputClassName}
            />
          </div>
        </div>
      </div>
    </SidePanel>
  );
}
