import { useNamespace } from '../../../../i18n/useNamespace';

import { Book, Calendar, Hash } from "../../../../shared/components/icons";
import { SMERS, YEARS, type RegisterForm } from "../../../../utils/register";
import { FieldWrapper, SelectWrapper } from "./FieldWrapper";

export function Step0({ form, set }: { form: RegisterForm; set: (k: string, v: string) => void }) {
  const { t } = useNamespace('auth');
  return (
    <div className="space-y-4" style={{ animation: "fade-in-up 0.3s ease both" }}>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("auth.register.fields.major", "Major")}</label>
          <SelectWrapper icon={<Book size={16} />}>
            <select className="input-field pl-10 pr-8 appearance-none" value={form.smer} onChange={e => set("smer", e.target.value)}>
              {SMERS.map(s => <option key={s}>{s}</option>)}
            </select>
          </SelectWrapper>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("auth.register.fields.indexNumber", "Student ID")}</label>
          <FieldWrapper icon={<Hash />}>
            <input type="number" className="input-field pl-10" min={1} max={300} placeholder="npr. 42" value={form.indexNumber} onChange={e => set("indexNumber", e.target.value)} />
          </FieldWrapper>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("auth.register.fields.enrollmentYear", "Enrollment year")}</label>
          <SelectWrapper icon={<Calendar />}>
            <select className="input-field pl-10 pr-8 appearance-none" value={form.enrollmentYear} onChange={e => set("enrollmentYear", e.target.value)}>
              {YEARS.map(y => <option key={y}>{y}</option>)}
            </select>
          </SelectWrapper>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("auth.register.fields.groupNumber", "Group")} <span className="text-gray-400 font-normal">({t("auth.register.fields.optional", "optional")})</span>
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
