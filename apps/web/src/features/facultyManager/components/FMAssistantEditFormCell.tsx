import { X, Check } from "../../../shared/components/icons";
import { Button } from "../../../shared/components/ui/forms/Button";
import { Field, iS } from "../../admin/components/shared";

export interface FMAssistantEditForm { firstName: string; lastName: string; email: string; }
export const EMPTY_FM_ASSISTANT_EDIT: FMAssistantEditForm = { firstName: "", lastName: "", email: "" };

interface Props {
  form: FMAssistantEditForm;
  onChange: (f: FMAssistantEditForm) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}

export function FMAssistantEditFormCell({ form, onChange, onSave, onCancel, isPending }: Props) {
  return (
    <td colSpan={4} className="px-5 py-4 bg-ink-200 border-t border-primary-300/40">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label="Ime">
          <input className={iS} value={form.firstName} onChange={(e) => onChange({ ...form, firstName: e.target.value })} />
        </Field>
        <Field label="Prezime">
          <input className={iS} value={form.lastName} onChange={(e) => onChange({ ...form, lastName: e.target.value })} />
        </Field>
        <Field label="Email">
          <input type="email" className={iS} value={form.email} onChange={(e) => onChange({ ...form, email: e.target.value })} />
        </Field>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </td>
  );
}
