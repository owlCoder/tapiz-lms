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
  univId: number | "";
  facId: number | "";
  onUnivChange: (id: number | "") => void;
  onFacChange: (id: number | "") => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}

export function FacultyFormCell({ universities, faculties, univId, facId, onUnivChange, onFacChange, onSave, onCancel, isPending }: Props) {
  const { t } = useNamespace('admin');
  return (
    <td colSpan={6} className="px-5 py-4 bg-ink-200 border-t border-warn/40">
      <div className="flex items-start gap-2 px-3 py-2.5 mb-4 bg-warn/10 border border-warn text-xs text-warn font-mono">
        {t("shared.errors.enrollmentWarn")}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label={t("shared.fields.university")}>
          <select className={iS} value={univId} onChange={(e) => onUnivChange(e.target.value ? Number(e.target.value) : "")}>
            <option value="">{t("shared.options.noLink")}</option>
            {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
          </select>
        </Field>
        {univId && (
          <Field label={t("shared.fields.faculty")}>
            <select className={iS} value={facId} onChange={(e) => onFacChange(e.target.value ? Number(e.target.value) : "")}>
              <option value="">{t("shared.options.noFaculty")}</option>
              {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
            </select>
          </Field>
        )}
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>{t("common.cancel")}</Button>
        <Button variant="warning" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>{t("shared.actions.change")}</Button>
      </div>
    </td>
  );
}
