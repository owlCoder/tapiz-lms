import { useTranslation } from "react-i18next";
import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { SectionHeader } from "../../../dashboard/components/SectionHeader";
import { Field, iS } from "../../../admin/components/shared";

export interface FMDeptOption { id: number; name: string; shortName: string | null; }
export interface FMChairOption { id: number; name: string; shortName: string | null; }

export const EMPTY_FM_ASSISTANT_CREATE = { firstName: "", lastName: "", email: "", password: "", departmentId: "" as string, chairId: "" as string };

interface Props {
  form: typeof EMPTY_FM_ASSISTANT_CREATE;
  onChange: (f: typeof EMPTY_FM_ASSISTANT_CREATE) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
  isError: boolean;
  departments: FMDeptOption[];
  chairs: FMChairOption[];
  chairsLoading?: boolean;
}

export function FMAssistantCreateForm({ form, onChange, onSave, onCancel, isPending, isError, departments, chairs, chairsLoading }: Props) {
  const { t } = useTranslation("admin");
  return (
    <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
      <SectionHeader num="+" title={t("fm.assistantForm.sectionTitle")} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label={t("fm.assistantForm.firstName")}>
          <input className={iS} value={form.firstName} onChange={(e) => onChange({ ...form, firstName: e.target.value })} />
        </Field>
        <Field label={t("fm.assistantForm.lastName")}>
          <input className={iS} value={form.lastName} onChange={(e) => onChange({ ...form, lastName: e.target.value })} />
        </Field>
        <Field label={t("fm.assistantForm.email")}>
          <input type="email" className={iS} value={form.email} onChange={(e) => onChange({ ...form, email: e.target.value })} placeholder="email@example.com" />
        </Field>
        <Field label={t("fm.assistantForm.password")}>
          <input type="password" className={iS} value={form.password} onChange={(e) => onChange({ ...form, password: e.target.value })} />
        </Field>
        <Field label={t("fm.assistantForm.department")}>
          <select
            className={iS}
            value={form.departmentId}
            onChange={(e) => onChange({ ...form, departmentId: e.target.value, chairId: "" })}
          >
            <option value="">{t("fm.assistantForm.noAssigned")}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}{d.shortName ? ` (${d.shortName})` : ""}</option>
            ))}
          </select>
        </Field>
        <Field label={t("fm.assistantForm.chair")}>
          <select
            className={iS}
            value={form.chairId}
            onChange={(e) => onChange({ ...form, chairId: e.target.value })}
            disabled={!form.departmentId || chairsLoading}
          >
            <option value="">{t("fm.assistantForm.noAssigned")}</option>
            {chairs.map((ch) => (
              <option key={ch.id} value={ch.id}>{ch.name}{ch.shortName ? ` (${ch.shortName})` : ""}</option>
            ))}
          </select>
        </Field>
      </div>
      {isError && <p className="text-warn text-xs font-mono">{t("fm.assistantForm.createError")}</p>}
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>{t("fm.assistantForm.cancel")}</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>{t("fm.assistantForm.create")}</Button>
      </div>
    </div>
  );
}
