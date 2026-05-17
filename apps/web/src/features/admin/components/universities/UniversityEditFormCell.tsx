import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Field, iS } from "../shared";

interface Props {
  form: { name: string; shortName: string; city: string };
  onChange: (f: { name: string; shortName: string; city: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}

export function UniversityEditFormCell({ form, onChange, onSave, onCancel, isPending }: Props) {
  return (
    <td colSpan={6} className="px-5 py-4 bg-ink-200 border-t border-primary-300/40">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label="Naziv">
          <input className={iS} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Kratko ime">
          <input className={iS} value={form.shortName} onChange={(e) => onChange({ ...form, shortName: e.target.value })} />
        </Field>
        <Field label="Grad (opciono)">
          <input className={iS} value={form.city} onChange={(e) => onChange({ ...form, city: e.target.value })} />
        </Field>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </td>
  );
}
