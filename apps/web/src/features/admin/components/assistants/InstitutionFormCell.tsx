import { useNamespace } from '../../../../i18n/useNamespace';
import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Field } from "../Field";
import { adminInputClass as iS } from "../adminFormStyles";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }

interface Props {
  universities: University[];
  faculties: Faculty[];
  form: { universityId: number | ""; facultyId: number | "" };
  onChange: (f: { universityId: number | ""; facultyId: number | "" }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}

export function InstitutionFormCell({ universities, faculties, form, onChange, onSave, onCancel, isPending }: Props) {
  const { t } = useNamespace('admin');
  return (
    <td colSpan={5} className="px-5 py-4 bg-ink-200 border-t border-signal-400/40">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label={t("shared.fields.university")}>
          <select className={iS} value={form.universityId}
            onChange={(e) => onChange({ universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
            <option value="">{t("shared.options.noLink")}</option>
            {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
          </select>
        </Field>
        {form.universityId && (
          <Field label={t("shared.fields.faculty")}>
            <select className={iS} value={form.facultyId}
              onChange={(e) => onChange({ ...form, facultyId: e.target.value ? Number(e.target.value) : "" })}>
              <option value="">{t("shared.options.noFaculty")}</option>
              {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
            </select>
          </Field>
        )}
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>{t("common.cancel")}</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>{t("common.save")}</Button>
      </div>
    </td>
  );
}
