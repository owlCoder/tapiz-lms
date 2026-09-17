import { useNamespace } from "../../../../i18n/useNamespace";
import { Calendar, Hash, Select } from "@tapizlabs/ui";
import { YEARS, type RegisterForm } from "../../../../utils/register";
import { FieldWrapper, SelectWrapper } from "./FieldWrapper";

export function Step0StudyDetails({ form, set }: { form: RegisterForm; set: (k: string, v: string) => void }) {
  const { t } = useNamespace("auth");
  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-txt-1 mb-1.5">{t("register.fields.indexNumber", "Student ID")}</label>
          <FieldWrapper icon={<Hash />}>
            <input type="number" className="input-field pl-10" min={1} max={300} placeholder="npr. 42" value={form.indexNumber} onChange={e => set("indexNumber", e.target.value)} />
          </FieldWrapper>
        </div>
        <div>
          <label className="block text-sm font-medium text-txt-1 mb-1.5">{t("register.fields.enrollmentYear", "Enrollment year")}</label>
          <SelectWrapper icon={<Calendar />}>
            <Select className="input-field pl-10 pr-8 appearance-none" value={form.enrollmentYear} onChange={e => set("enrollmentYear", e.target.value)}>
              {YEARS.map((year) => <option key={year} value={String(year)}>{year}</option>)}
            </Select>
          </SelectWrapper>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-txt-1 mb-1.5">
            {t("register.fields.groupNumber", "Group")} <span className="text-txt-3 font-normal">({t("register.fields.optional", "optional")})</span>
          </label>
          <FieldWrapper icon={<Hash size={16} />}>
            <input
              type="number"
              className="input-field pl-10"
              min={1}
              max={100}
              placeholder="npr. 3"
              value={form.grupa}
              onChange={e => set("grupa", e.target.value)}
            />
          </FieldWrapper>
        </div>
      </div>
    </div>
  );
}
