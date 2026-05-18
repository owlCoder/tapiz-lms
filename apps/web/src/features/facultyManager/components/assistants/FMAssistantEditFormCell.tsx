import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Field, iS } from "../../../admin/components/shared";
import type { FMDeptOption, FMChairOption } from "./FMAssistantCreateForm";

export interface FMAssistantEditForm { firstName: string; lastName: string; email: string; departmentId: string; chairId: string; }
export const EMPTY_FM_ASSISTANT_EDIT: FMAssistantEditForm = { firstName: "", lastName: "", email: "", departmentId: "", chairId: "" };

interface Props {
  form: FMAssistantEditForm;
  onChange: (f: FMAssistantEditForm) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
  departments: FMDeptOption[];
  chairs: FMChairOption[];
  chairsLoading?: boolean;
}

export function FMAssistantEditFormCell({ form, onChange, onSave, onCancel, isPending, departments, chairs, chairsLoading }: Props) {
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
        <Field label="Departman">
          <select
            className={iS}
            value={form.departmentId}
            onChange={(e) => onChange({ ...form, departmentId: e.target.value, chairId: "" })}
          >
            <option value="">— nije dodeljen —</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}{d.shortName ? ` (${d.shortName})` : ""}</option>
            ))}
          </select>
        </Field>
        <Field label="Katedra">
          <select
            className={iS}
            value={form.chairId}
            onChange={(e) => onChange({ ...form, chairId: e.target.value })}
            disabled={!form.departmentId || chairsLoading}
          >
            <option value="">— nije dodeljena —</option>
            {chairs.map((ch) => (
              <option key={ch.id} value={ch.id}>{ch.name}{ch.shortName ? ` (${ch.shortName})` : ""}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </td>
  );
}
