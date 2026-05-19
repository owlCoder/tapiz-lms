import { ChevronDown } from "../../../../shared/components/icons";
import type { Subject } from "../../../../shared/models/Subject";
import { useNamespace } from "../../../../i18n/useNamespace";

export interface SubjectPickerProps {
  label: string;
  value: number | null;
  onChange: (id: number, sub: Subject) => void;
  subjects: Subject[];
  exclude?: number | null;
  colorClass: string;
}

export function SubjectPicker({ label, value, onChange, subjects, exclude, colorClass }: SubjectPickerProps) {
  const { t } = useNamespace('analytics');
  const available = subjects.filter((s) => s.id !== exclude);
  return (
    <div className="flex-1 min-w-0">
      <label className={`block text-xs font-medium mb-1 ${colorClass}`}>{label}</label>
      <div className="relative">
        <select
          className="input-field text-sm w-full appearance-none pr-8"
          value={value ?? ""}
          onChange={(e) => {
            const id = parseInt(e.target.value);
            const found = subjects.find((s) => s.id === id);
            if (found) onChange(id, found);
          }}
        >
          <option value="">{t("compare.selectSubject")}</option>
          {available.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} {s.academicYear}
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>
    </div>
  );
}
