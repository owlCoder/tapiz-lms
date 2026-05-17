import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Field, iS, PLAN_OPTS, PLAN_LABEL } from "../shared";

interface Props {
  form: { plan: string; planExpiresAt: string };
  onChange: (f: { plan: string; planExpiresAt: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}

export function PlanFormCell({ form, onChange, onSave, onCancel, isPending }: Props) {
  return (
    <td colSpan={5} className="px-5 py-4 bg-ink-200 border-t border-primary-300/40">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Plan">
          <select className={iS} value={form.plan} onChange={(e) => onChange({ ...form, plan: e.target.value })}>
            {PLAN_OPTS.map((p) => <option key={p} value={p}>{PLAN_LABEL[p]}</option>)}
          </select>
        </Field>
        <Field label="Ističe (opciono)">
          <input type="date" className={iS} value={form.planExpiresAt} onChange={(e) => onChange({ ...form, planExpiresAt: e.target.value })} />
        </Field>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </td>
  );
}
