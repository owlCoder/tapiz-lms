import type { ReactNode } from "react";
import { Input, Select } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { YEARS } from "../../../utils/register";
import type { StudentFields } from "../models/studentForm";
import { StudyProgramSelect } from "./StudyProgramSelect";

interface StudentFormFieldsProps {
  idPrefix: string;
  fields: StudentFields;
  onChange: (field: keyof StudentFields, value: string) => void;
  /** Under the e-mail field, such as where the suggestion comes from. */
  emailNote?: ReactNode;
}

/** Name, studies and e-mail of a student. */
export function StudentFormFields({ idPrefix, fields, onChange, emailNote }: StudentFormFieldsProps) {
  const { t } = useNamespace("subjects");
  const id = (name: string) => `${idPrefix}-${name}`;
  const year = Number(fields.enrollmentYear);
  // An older record keeps its own year even when it is outside the list.
  const years = !year || YEARS.includes(year) ? YEARS : [...YEARS, year];

  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="label" htmlFor={id("last")}>{t("students.add.lastNameLabel")}</label>
        <Input id={id("last")} className="w-full" value={fields.lastName} onChange={(event) => onChange("lastName", event.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor={id("first")}>{t("students.add.firstNameLabel")}</label>
        <Input id={id("first")} className="w-full" value={fields.firstName} onChange={(event) => onChange("firstName", event.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor={id("smer")}>{t("students.add.majorLabel")}</label>
        <StudyProgramSelect id={id("smer")} value={fields.smer} onChange={(smer) => onChange("smer", smer)} placeholder={t("students.add.majorPlaceholder")} />
      </div>
      <div>
        <label className="label" htmlFor={id("index")}>{t("students.add.indexLabel")}</label>
        <Input id={id("index")} className="w-full" type="number" min={1} max={300} value={fields.indexNumber} onChange={(event) => onChange("indexNumber", event.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor={id("year")}>{t("students.add.yearLabel")}</label>
        <Select id={id("year")} className="w-full" value={fields.enrollmentYear} onChange={(event) => onChange("enrollmentYear", event.target.value)}>
          {years.map((option) => <option key={option} value={option}>{option}</option>)}
        </Select>
      </div>
      <div>
        <label className="label" htmlFor={id("group")}>{`${t("students.add.groupLabel")} ${t("students.add.groupOptional")}`}</label>
        <Input id={id("group")} className="w-full" type="number" min={1} max={100} value={fields.grupa} onChange={(event) => onChange("grupa", event.target.value)} />
      </div>
      <div className="col-span-2">
        <label className="label" htmlFor={id("email")}>{t("students.add.emailLabel")}</label>
        <Input id={id("email")} className="w-full" type="email" value={fields.email} onChange={(event) => onChange("email", event.target.value)} />
        {emailNote}
      </div>
    </div>
  );
}
