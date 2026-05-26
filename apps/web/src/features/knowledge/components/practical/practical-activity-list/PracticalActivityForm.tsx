import { useTranslation } from "react-i18next";
import { PostEditor } from "../../../../posts/components/PostEditor";
import * as Icon from "../../../../../shared/components/icons";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { ACTIVITY_TYPES } from "./constants";
import type { ActivityFormMode, ActivityFormState } from "./types";

interface PracticalActivityFormProps {
  mode: ActivityFormMode;
  form: ActivityFormState;
  isPending: boolean;
  canSubmit: boolean;
  onChange: (next: ActivityFormState) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

const labelClassName = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--color-txt-3)]";
const inputClassName = "w-full border border-[var(--color-border-hi)] bg-[var(--color-ink-400)] px-3 py-2 text-sm text-[var(--color-txt-1)] outline-none";

export function PracticalActivityForm({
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
    <div className="space-y-4 border border-[var(--color-border-hi)] border-t-2 border-t-[var(--color-primary-300)] bg-[var(--color-ink-200)] p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.15)] bg-[rgba(94,231,255,0.08)]">
          <Icon.FileUpload size={14} className="text-[var(--color-primary-300)]" />
        </div>
        <p className="text-sm font-semibold text-[var(--color-txt-1)]">
          {mode === "edit" ? t("practical.editTitle") : t("practical.newTitle")}
        </p>
      </div>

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
                    ? "border-[var(--color-primary-300)] bg-[rgba(94,231,255,0.1)] text-[var(--color-primary-300)]"
                    : "border-[var(--color-border-hi)] bg-[var(--color-ink-400)] text-[var(--color-txt-3)]"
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

      <div className="flex items-center gap-2 border-t border-t-[var(--color-border)] pt-1">
        <Button
          size="sm"
          icon={<Icon.Check size={13} />}
          disabled={!canSubmit}
          loading={isPending}
          onClick={onSubmit}
        >
          {mode === "edit" ? t("practical.saveChanges") : t("practical.createActivity")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<Icon.X size={13} />}
          onClick={onCancel}
          disabled={isPending}
        >
          {t("practical.cancel")}
        </Button>
      </div>
    </div>
  );
}
