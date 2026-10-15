import { Select } from "@tapizlabs/ui";
import { YEARS } from "../../../../utils/register";
import type { AddStudentForm } from "./types";

interface AcademicFieldsSectionProps {
  form: AddStudentForm;
  t: (key: string, params?: Record<string, unknown>) => string;
  onFieldChange: (field: keyof AddStudentForm, value: string) => void;
}

export function AcademicFieldsSection({ form, t, onFieldChange }: AcademicFieldsSectionProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="label">{t("students.add.majorLabel")}</label>
        <input
          className="input-field w-full"
          type="text"
          maxLength={10}
          placeholder="npr. PR"
          value={form.smer}
          onChange={(event) => onFieldChange("smer", event.target.value)}
        />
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
        <Select
          className="w-full"
          value={form.enrollmentYear}
          onChange={(event) => onFieldChange("enrollmentYear", event.target.value)}
        >
          {YEARS.map((year) => (
            <option key={year}>{year}</option>
          ))}
        </Select>
      </div>

      <div>
        <label className="label">
          {t("students.add.groupLabel")}{" "}
          <span className="text-3xs font-normal text-txt-3">{t("students.add.groupOptional")}</span>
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

