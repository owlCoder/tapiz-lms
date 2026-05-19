import { useNamespace } from '../../../../i18n/useNamespace';
import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { SectionHeader } from "../../../dashboard/components/SectionHeader";
import { Field, iS } from "../shared";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }

export const EMPTY_CREATE = { universityId: "" as number | "", facultyId: "" as number | "", email: "", firstName: "", lastName: "", password: "" };

interface Props {
  form: typeof EMPTY_CREATE;
  onChange: (f: typeof EMPTY_CREATE) => void;
  universities: University[];
  faculties: Faculty[];
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
  isError: boolean;
}

export function ManagerCreateForm({ form, onChange, universities, faculties, onSave, onCancel, isPending, isError }: Props) {
  const { t } = useNamespace('admin');
  return (
    <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
      <SectionHeader num="+" title={t("adminShared.forms.newManager")} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label={t("adminShared.fields.university")}>
          <select className={iS} value={form.universityId}
            onChange={(e) => onChange({ ...form, universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
            <option value="">{t("adminShared.options.selectUniversity")}</option>
            {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
          </select>
        </Field>
        <Field label={t("adminShared.fields.faculty")}>
          <select className={iS} value={form.facultyId}
            onChange={(e) => onChange({ ...form, facultyId: e.target.value ? Number(e.target.value) : "" })}
            disabled={!form.universityId}>
            <option value="">{t("adminShared.options.selectFaculty")}</option>
            {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
          </select>
        </Field>
        <Field label={t("adminShared.fields.email")}>
          <input type="email" className={iS} value={form.email} onChange={(e) => onChange({ ...form, email: e.target.value })} placeholder="email@example.com" />
        </Field>
        <Field label={t("adminShared.fields.firstName")}>
          <input className={iS} value={form.firstName} onChange={(e) => onChange({ ...form, firstName: e.target.value })} />
        </Field>
        <Field label={t("adminShared.fields.lastName")}>
          <input className={iS} value={form.lastName} onChange={(e) => onChange({ ...form, lastName: e.target.value })} />
        </Field>
        <Field label={t("adminShared.fields.password")}>
          <input type="password" className={iS} value={form.password} onChange={(e) => onChange({ ...form, password: e.target.value })} />
        </Field>
      </div>
      {isError && <p className="text-warn text-xs font-mono">{t("adminShared.errors.createErrorCheck")}</p>}
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>{t("common.cancel")}</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>{t("adminShared.actions.create")}</Button>
      </div>
    </div>
  );
}
