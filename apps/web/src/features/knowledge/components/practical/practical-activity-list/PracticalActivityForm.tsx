import { useTranslation } from "react-i18next";
import { BaseModal, Button, Check, Edit, FieldLabel, Plus, X } from "@tapizlabs/ui";
import { PostEditor } from "../../../../posts/components/PostEditor";
import { ACTIVITY_TYPES } from "./constants";
import type { ActivityFormMode, ActivityFormState } from "./types";
import { DateTimeField } from "../../../../../shared/components/ui/date/DateTimeField";

interface PracticalActivityFormProps {
  mode: ActivityFormMode;
  form: ActivityFormState;
  isPending: boolean;
  canSubmit: boolean;
  onChange: (next: ActivityFormState) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export function PracticalActivityForm({ mode, form, isPending, canSubmit, onChange, onCancel, onSubmit }: PracticalActivityFormProps) {
  const { t } = useTranslation("knowledge");
  const dateFields = [
    { key: "visibleFrom", label: t("practical.visibleFrom") },
    { key: "uploadsOpenAt", label: t("practical.uploadFrom") },
    { key: "uploadsCloseAt", label: t("practical.uploadUntil") },
  ] as const;

  return (
    <BaseModal
      isOpen
      onClose={onCancel}
      size="xl"
      title={mode === "edit" ? t("practical.editTitle") : t("practical.newTitle")}
      icon={mode === "edit" ? <Edit size={18} /> : <Plus size={18} />}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onCancel} disabled={isPending}>{t("practical.cancel")}</Button>
          <Button icon={<Check size={15} />} disabled={!canSubmit} loading={isPending} onClick={onSubmit}>
            {mode === "edit" ? t("practical.saveChanges") : t("practical.createActivity")}
          </Button>
        </>
      )}
    >
      <div className="space-y-4 text-left">
        <div>
          <FieldLabel htmlFor="activity-name">{t("practical.nameLabel")}</FieldLabel>
          <input id="activity-name" autoFocus value={form.title} onChange={(event) => onChange({ ...form, title: event.target.value })} className="input-field w-full" placeholder={t("practical.namePlaceholder")} />
        </div>

        <div>
          <FieldLabel>{t("practical.typeLabel")}</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_TYPES.map((activityType) => {
              const isActive = form.activityType === activityType;
              return (
                <button
                  key={activityType}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onChange({ ...form, activityType })}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive ? "border-(--tapiz-selected) bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "border-border text-txt-3 hover:border-border-hi"
                  }`}
                >
                  {activityType}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <FieldLabel>{t("practical.descLabel")}</FieldLabel>
          <PostEditor content={form.description} onChange={(description) => onChange({ ...form, description })} placeholder={t("practical.descPlaceholder")} />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {dateFields.map((field) => (
            <div key={field.key}>
              <FieldLabel htmlFor={`activity-${field.key}`}>{field.label}</FieldLabel>
              <DateTimeField id={`activity-${field.key}`} value={form[field.key]} onChange={(value) => onChange({ ...form, [field.key]: value })} />
            </div>
          ))}
          <div>
            <FieldLabel htmlFor="activity-size">{t("practical.maxFileSize")}</FieldLabel>
            <input id="activity-size" type="number" min={1} max={100} value={form.maxFileSizeMb} onChange={(event) => onChange({ ...form, maxFileSizeMb: event.target.value })} className="input-field w-full" />
          </div>
        </div>
      </div>
    </BaseModal>
  );
}
