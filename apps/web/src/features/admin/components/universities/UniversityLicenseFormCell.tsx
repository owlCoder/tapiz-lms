import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Field, iS, PLAN_OPTS, PLAN_LABEL } from "../shared";

interface Props {
  form: { plan: string; licenseActive: boolean; licenseExpiresAt: string };
  onChange: (f: { plan: string; licenseActive: boolean; licenseExpiresAt: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}

export function UniversityLicenseFormCell({ form, onChange, onSave, onCancel, isPending }: Props) {
  return (
    <td colSpan={6} className="px-5 py-4 bg-ink-200 border-t border-signal-400/40">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label="Plan">
          <select className={iS} value={form.plan} onChange={(e) => onChange({ ...form, plan: e.target.value })}>
            {PLAN_OPTS.map((p) => <option key={p} value={p}>{PLAN_LABEL[p]}</option>)}
          </select>
        </Field>
        <Field label="Licenca ističe (opciono)">
          <input type="date" className={iS} value={form.licenseExpiresAt} onChange={(e) => onChange({ ...form, licenseExpiresAt: e.target.value })} />
        </Field>
        <div className="flex items-center gap-3 pt-5">
          <input type="checkbox" id="licActive" checked={form.licenseActive}
            onChange={(e) => onChange({ ...form, licenseActive: e.target.checked })} className="accent-primary-300 w-4 h-4" />
          <label htmlFor="licActive" className="text-sm text-txt-2">Licenca aktivna</label>
        </div>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </td>
  );
}
