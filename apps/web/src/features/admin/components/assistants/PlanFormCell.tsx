import { useNamespace } from '../../../../i18n/useNamespace';
import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Field } from "../Field";
import { adminInputClass as iS } from "../adminFormStyles";
import { PLAN_TYPES } from "../../../plan/planConfig";

interface Props {
  form: { plan: string; planExpiresAt: string };
  onChange: (f: { plan: string; planExpiresAt: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}

export function PlanFormCell({ form, onChange, onSave, onCancel, isPending }: Props) {
  const { t } = useNamespace('admin');
  return (
    <td colSpan={5} className="px-5 py-4 bg-ink-200 border-t border-primary-300/40">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label={t("shared.fields.plan")}>
          <select className={iS} value={form.plan} onChange={(e) => onChange({ ...form, plan: e.target.value })}>
            {PLAN_TYPES.map((p) => <option key={p} value={p}>{t(`adminShared.plans.${p}`)}</option>)}
          </select>
        </Field>
        <Field label={t("shared.fields.planExpires")}>
          <input type="date" className={iS} value={form.planExpiresAt} onChange={(e) => onChange({ ...form, planExpiresAt: e.target.value })} />
        </Field>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>{t("common.cancel")}</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>{t("common.save")}</Button>
      </div>
    </td>
  );
}
