import { useNamespace } from "../../../../i18n/useNamespace";
import { Info, Mail, User } from "@tapizlabs/ui";
import { type RegisterForm } from "../../../../utils/register";
import { AuthField } from "../layout/AuthField";

export function Step1({ form, set, setEmail }: { form: RegisterForm; set: (k: string, v: string) => void; setEmail?: (v: string) => void }) {
  const { t } = useNamespace("auth");
  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
        <AuthField id="register-last-name" label={t("register.fields.lastName")} icon={<User size={18} />}>
          <input id="register-last-name" type="text" className="input-field" autoComplete="family-name" placeholder={t("register.placeholders.lastName")} value={form.lastName} onChange={(e) => set("lastName", e.target.value)} autoFocus />
        </AuthField>
        <AuthField id="register-first-name" label={t("register.fields.firstName")} icon={<User size={18} />}>
          <input id="register-first-name" type="text" className="input-field" autoComplete="given-name" placeholder={t("register.placeholders.firstName")} value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
        </AuthField>
      </div>
      <AuthField
        id="register-email"
        label={t("forgotPassword.emailLabel")}
        icon={<Mail size={18} />}
        footer={
          <p className="auth-hint">
            <Info size={14} />
            {form.email ? t("register.fields.emailAuto") : t("register.fields.emailHint")}
          </p>
        }
      >
        <input
          id="register-email"
          type="email"
          className="input-field"
          placeholder={t("forgotPassword.emailPlaceholder")}
          value={form.email}
          onChange={(e) => (setEmail ? setEmail(e.target.value) : set("email", e.target.value))}
          autoComplete="email"
        />
      </AuthField>
    </div>
  );
}
