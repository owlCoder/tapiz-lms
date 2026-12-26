import { useNamespace } from "../../../../i18n/useNamespace";
import { type RegisterForm } from "../../../../utils/register";
import { PasswordField } from "../layout/PasswordField";
import { PasswordMatch } from "../layout/PasswordMatch";
import { PasswordStrength } from "../layout/PasswordStrength";
import { RegisterSummary } from "./RegisterSummary";

export function Step2({ form, set }: { form: RegisterForm; set: (k: string, v: string) => void }) {
  const { t } = useNamespace("auth");
  return (
    <div className="space-y-4 animate-fade-in-up">
      <RegisterSummary form={form} />
      <PasswordField
        id="register-password"
        label={t("resetPassword.newPassword")}
        placeholder={t("resetPassword.minChars")}
        value={form.password}
        onChange={(e) => set("password", e.target.value)}
        autoFocus
        autoComplete="new-password"
        footer={<PasswordStrength password={form.password} />}
      />
      <PasswordField
        id="register-confirm"
        label={t("resetPassword.confirmPassword")}
        placeholder={t("register.fields.repeatPassword")}
        value={form.confirmPassword}
        onChange={(e) => set("confirmPassword", e.target.value)}
        autoComplete="new-password"
        footer={<PasswordMatch password={form.password} confirmation={form.confirmPassword} />}
      />
    </div>
  );
}
