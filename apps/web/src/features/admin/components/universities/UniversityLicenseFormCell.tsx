import { useNamespace } from '../../../../i18n/useNamespace';
import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Field } from "../Field";
import { adminInputClass as iS } from "../adminFormStyles";
import { PLAN_TYPES } from "../../../plan/planConfig";

interface Props {
  form: { plan: string; licenseActive: boolean; licenseExpiresAt: string };
  onChange: (f: { plan: string; licenseActive: boolean; licenseExpiresAt: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}

export function UniversityLicenseFormCell({ form, onChange, onSave, onCancel, isPending }: Props) {
  const { t } = useNamespace('admin');
  return (
    <td colSpan={6} className="px-5 py-4 bg-ink-200 border-t border-signal-400/40">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label={t("shared.fields.plan")}>
          <select className={iS} value={form.plan} onChange={(e) => onChange({ ...form, plan: e.target.value })}>
            {PLAN_TYPES.map((p) => <option key={p} value={p}>{t(`adminShared.plans.${p}`)}</option>)}
          </select>
        </Field>
        <Field label={t("shared.fields.licenseExpires")}>
          <input type="date" className={iS} value={form.licenseExpiresAt} onChange={(e) => onChange({ ...form, licenseExpiresAt: e.target.value })} />
        </Field>
        <div className="flex items-center gap-3 pt-5">
          <input type="checkbox" id="licActiveUniv" checked={form.licenseActive}
            onChange={(e) => onChange({ ...form, licenseActive: e.target.checked })} className="accent-primary-300 w-4 h-4" />
          <label htmlFor="licActiveUniv" className="text-sm text-txt-2">{t("shared.fields.licenseActive")}</label>
        </div>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>{t("common.cancel")}</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>{t("common.save")}</Button>
      </div>
    </td>
  );
}
