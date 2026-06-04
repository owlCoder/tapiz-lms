import { ChevronDown } from "@tapizlabs/ui";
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
      <label className={`mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] ${colorClass}`}>{label}</label>
      <div className="relative">
        <select
          className="input-field w-full appearance-none pr-8 text-sm"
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
        <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-txt-4" />
      </div>
    </div>
  );
}
