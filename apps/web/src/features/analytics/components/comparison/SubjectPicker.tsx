import { Select } from "@tapizlabs/ui";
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
      <label className={`mb-1.5 block text-xs font-semibold ${colorClass}`}>{label}</label>
      <Select
        className="w-full"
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
      </Select>
    </div>
  );
}
