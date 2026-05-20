import { useNamespace } from '../../../../i18n/useNamespace';
import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Field } from "../Field";
import { adminInputClass as iS } from "../adminFormStyles";
import { EMPTY_EDIT } from "./managerFormDefaults";

interface Props {
  form: typeof EMPTY_EDIT;
  onChange: (f: typeof EMPTY_EDIT) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}

export function ManagerEditFormCell({ form, onChange, onSave, onCancel, isPending }: Props) {
  const { t } = useNamespace('admin');
  return (
    <td colSpan={5} className="px-5 py-4 bg-ink-200 border-t border-primary-300/40">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label={t("shared.fields.firstName")}>
          <input className={iS} value={form.firstName} onChange={(e) => onChange({ ...form, firstName: e.target.value })} />
        </Field>
        <Field label={t("shared.fields.lastName")}>
          <input className={iS} value={form.lastName} onChange={(e) => onChange({ ...form, lastName: e.target.value })} />
        </Field>
        <Field label={t("shared.fields.email")}>
          <input type="email" className={iS} value={form.email} onChange={(e) => onChange({ ...form, email: e.target.value })} />
        </Field>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>{t("common.cancel")}</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>{t("common.save")}</Button>
      </div>
    </td>
  );
}
