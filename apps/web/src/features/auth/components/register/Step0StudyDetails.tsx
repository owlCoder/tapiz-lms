import { useNamespace } from "../../../../i18n/useNamespace";
import { Calendar, Hash, Select, Users } from "@tapizlabs/ui";
import { YEARS, type RegisterForm } from "../../../../utils/register";
import { AuthField } from "../layout/AuthField";

export function Step0StudyDetails({ form, set }: { form: RegisterForm; set: (k: string, v: string) => void }) {
  const { t } = useNamespace("auth");
  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
        <AuthField id="register-index" label={t("register.fields.indexNumber")} icon={<Hash size={18} />}>
          <input id="register-index" type="number" className="input-field" min={1} max={300} placeholder={t("register.placeholders.indexNumber")} value={form.indexNumber} onChange={(e) => set("indexNumber", e.target.value)} autoFocus />
        </AuthField>
        <AuthField id="register-year" label={t("register.fields.enrollmentYear")} icon={<Calendar size={18} />}>
          <Select id="register-year" value={form.enrollmentYear} onChange={(e) => set("enrollmentYear", e.target.value)}>
            {YEARS.map((year) => <option key={year} value={String(year)}>{year}</option>)}
          </Select>
        </AuthField>
      </div>
      <AuthField id="register-group" label={t("register.fields.groupNumber")} note={t("register.fields.optional")} icon={<Users size={18} />}>
        <input id="register-group" type="number" className="input-field" min={1} max={100} placeholder={t("register.placeholders.group")} value={form.grupa} onChange={(e) => set("grupa", e.target.value)} />
      </AuthField>
    </div>
  );
}
