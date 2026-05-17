import { X, Check } from "../../../shared/components/icons";
import { Button } from "../../../shared/components/ui/forms/Button";
import { SectionHeader } from "../../dashboard/components/SectionHeader";
import { Field, iS } from "../../admin/components/shared";

export const EMPTY_FM_ASSISTANT_CREATE = { firstName: "", lastName: "", email: "", password: "" };

interface Props {
  form: typeof EMPTY_FM_ASSISTANT_CREATE;
  onChange: (f: typeof EMPTY_FM_ASSISTANT_CREATE) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
  isError: boolean;
}

export function FMAssistantCreateForm({ form, onChange, onSave, onCancel, isPending, isError }: Props) {
  return (
    <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
      <SectionHeader num="+" title="NOVI ASISTENT" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Ime">
          <input className={iS} value={form.firstName} onChange={(e) => onChange({ ...form, firstName: e.target.value })} />
        </Field>
        <Field label="Prezime">
          <input className={iS} value={form.lastName} onChange={(e) => onChange({ ...form, lastName: e.target.value })} />
        </Field>
        <Field label="Email">
          <input type="email" className={iS} value={form.email} onChange={(e) => onChange({ ...form, email: e.target.value })} placeholder="email@example.com" />
        </Field>
        <Field label="Lozinka">
          <input type="password" className={iS} value={form.password} onChange={(e) => onChange({ ...form, password: e.target.value })} />
        </Field>
      </div>
      {isError && <p className="text-warn text-xs font-mono">Greška pri kreiranju. Proverite podatke.</p>}
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>Kreiraj</Button>
      </div>
    </div>
  );
}
