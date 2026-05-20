import { useNamespace } from '../../../../i18n/useNamespace';
import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Field } from "../Field";
import { adminInputClass as iS } from "../adminFormStyles";

interface Props {
  form: { name: string; shortName: string };
  onChange: (f: { name: string; shortName: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}

export function FacultyEditFormCell({ form, onChange, onSave, onCancel, isPending }: Props) {
  const { t } = useNamespace('admin');
  return (
    <td colSpan={5} className="px-5 py-4 bg-ink-200 border-t border-primary-300/40">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label={t("shared.fields.name")}>
          <input className={iS} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} />
        </Field>
        <Field label={t("shared.fields.shortName")}>
          <input className={iS} value={form.shortName} onChange={(e) => onChange({ ...form, shortName: e.target.value })} />
        </Field>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>{t("common.cancel")}</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>{t("common.save")}</Button>
      </div>
    </td>
  );
}
