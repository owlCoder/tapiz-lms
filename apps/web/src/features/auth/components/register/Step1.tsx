import { useNamespace } from '../../../../i18n/useNamespace';

import { Info, Mail, User } from "../../../../shared/components/icons";
import { type RegisterForm } from "../../../../utils/register";
import { FieldWrapper } from "./FieldWrapper";

export function Step1({ form, set, setEmail }: { form: RegisterForm; set: (k: string, v: string) => void; setEmail?: (v: string) => void }) {
  const { t } = useNamespace('auth');
  return (
    <div className="space-y-4" style={{ animation: "fade-in-up 0.3s ease both" }}>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("auth.register.fields.lastName", "Last name")}</label>
          <FieldWrapper icon={<User />}>
            <input type="text" className="input-field pl-10" placeholder="Prezimic" value={form.lastName} onChange={e => set("lastName", e.target.value)} autoFocus />
          </FieldWrapper>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("auth.register.fields.firstName", "First name")}</label>
          <FieldWrapper icon={<User />}>
            <input type="text" className="input-field pl-10" placeholder="Ana" value={form.firstName} onChange={e => set("firstName", e.target.value)} />
          </FieldWrapper>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("auth.forgotPassword.emailLabel")}</label>
        <FieldWrapper icon={<Mail />}>
          <input
            type="email"
            className="input-field pl-10"
            placeholder="prezime.pr1.2026@uns.ac.rs"
            value={form.email}
            onChange={e => setEmail ? setEmail(e.target.value) : set("email", e.target.value)}
            autoComplete="email"
          />
        </FieldWrapper>
        <p className="mt-1.5 text-xs text-gray-400 flex items-center gap-1">
          <Info size={11} />
          {form.email ? t("auth.register.fields.emailAuto", "Email is auto-generated — you can edit it") : t("auth.register.fields.emailHint", "Use UNS institutional address (@uns.ac.rs)")}
        </p>
      </div>
    </div>
  );
}
