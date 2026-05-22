import { useNamespace } from '../../../../i18n/useNamespace';
import { X, Check } from "../../../../shared/components/icons";
import { FormError } from "../../../../shared/components/ui/feedback/FormError";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { SectionHeader } from "../../../dashboard/components/SectionHeader";
import { Field } from "../Field";
import { adminInputClass as iS } from "../adminFormStyles";

interface Props {
  form: { name: string; shortName: string; city: string };
  onChange: (f: { name: string; shortName: string; city: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
  isError: boolean;
}

export function UniversityCreateForm({ form, onChange, onSave, onCancel, isPending, isError }: Props) {
  const { t } = useNamespace('admin');
  return (
    <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
      <SectionHeader num="+" title={t("shared.forms.newUniversity")} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label={t("shared.fields.name")}>
          <input className={iS} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} placeholder={t("shared.placeholders.university")} />
        </Field>
        <Field label={t("shared.fields.shortName")}>
          <input className={iS} value={form.shortName} onChange={(e) => onChange({ ...form, shortName: e.target.value })} placeholder={t("shared.placeholders.universityShort")} />
        </Field>
        <Field label={t("shared.fields.city")}>
          <input className={iS} value={form.city} onChange={(e) => onChange({ ...form, city: e.target.value })} placeholder={t("shared.placeholders.city")} />
        </Field>
      </div>
      <FormError message={isError ? t("shared.errors.createError") : null} />
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" icon={<X size={14} />} onClick={onCancel}>{t("common.cancel")}</Button>
        <Button variant="primary" icon={<Check size={14} />} onClick={onSave} loading={isPending}>{t("common.save")}</Button>
      </div>
    </div>
  );
}
