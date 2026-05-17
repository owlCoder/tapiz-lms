import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { SectionHeader } from "../../../dashboard/components/SectionHeader";
import { Field, iS } from "../shared";

interface Props {
  form: { name: string; shortName: string; city: string };
  onChange: (f: { name: string; shortName: string; city: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
  isError: boolean;
}

export function UniversityCreateForm({ form, onChange, onSave, onCancel, isPending, isError }: Props) {
  return (
    <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
      <SectionHeader num="+" title="NOVI UNIVERZITET" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label="Naziv">
          <input className={iS} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} placeholder="Npr. Univerzitet u Novom Sadu" />
        </Field>
        <Field label="Kratko ime">
          <input className={iS} value={form.shortName} onChange={(e) => onChange({ ...form, shortName: e.target.value })} placeholder="Npr. UNS" />
        </Field>
        <Field label="Grad (opciono)">
          <input className={iS} value={form.city} onChange={(e) => onChange({ ...form, city: e.target.value })} placeholder="Npr. Novi Sad" />
        </Field>
      </div>
      {isError && <p className="text-warn text-xs font-mono">Greška pri kreiranju.</p>}
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" icon={<X size={14} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" icon={<Check size={14} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </div>
  );
}
