import { ChevronDown } from "../../../../shared/components/icons";
import { SMERS, YEARS } from "../../../../utils/register";
import type { AddStudentForm } from "./types";

interface AcademicFieldsSectionProps {
  form: AddStudentForm;
  t: (key: string, params?: Record<string, unknown>) => string;
  onFieldChange: (field: keyof AddStudentForm, value: string) => void;
}

export function AcademicFieldsSection({ form, t, onFieldChange }: AcademicFieldsSectionProps) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
      <div>
        <label className="label">{t("students.add.majorLabel")}</label>
        <div className="relative">
          <select
            className="input-field w-full appearance-none pr-8"
            value={form.smer}
            onChange={(event) => onFieldChange("smer", event.target.value)}
          >
            {SMERS.map((smer) => (
              <option key={smer}>{smer}</option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            <ChevronDown size={14} />
          </span>
        </div>
      </div>

      <div>
        <label className="label">{t("students.add.indexLabel")}</label>
        <input
          className="input-field w-full"
          type="number"
          min={1}
          max={300}
          placeholder={t("students.add.indexPlaceholder")}
          value={form.indexNumber}
          onChange={(event) => onFieldChange("indexNumber", event.target.value)}
        />
      </div>

      <div>
        <label className="label">{t("students.add.yearLabel")}</label>
        <div className="relative">
          <select
            className="input-field w-full appearance-none pr-8"
            value={form.enrollmentYear}
            onChange={(event) => onFieldChange("enrollmentYear", event.target.value)}
          >
            {YEARS.map((year) => (
              <option key={year}>{year}</option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            <ChevronDown size={14} />
          </span>
        </div>
      </div>

      <div>
        <label className="label">
          {t("students.add.groupLabel")}{" "}
          <span className="text-[10px] font-normal text-gray-400">{t("students.add.groupOptional")}</span>
        </label>
        <input
          className="input-field w-full"
          type="number"
          min={1}
          max={100}
          placeholder={t("students.add.groupPlaceholder")}
          value={form.grupa}
          onChange={(event) => onFieldChange("grupa", event.target.value)}
        />
      </div>
    </div>
  );
}
