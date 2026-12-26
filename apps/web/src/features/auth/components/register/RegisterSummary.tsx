import { Book, Hash, Mail, User } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { RegisterForm } from "../../../../utils/register";

/** What the faculty will check, shown before the account is created. */
export function RegisterSummary({ form }: { form: RegisterForm }) {
  const { t } = useNamespace("auth");
  const rows = [
    { icon: <User size={15} />, label: t("register.summary.student"), value: `${form.firstName} ${form.lastName}`.trim() },
    { icon: <Book size={15} />, label: t("register.fields.major"), value: form.studyProgramShortName },
    { icon: <Hash size={15} />, label: t("register.fields.indexNumber"), value: `${form.indexNumber}/${form.enrollmentYear}` },
    { icon: <Mail size={15} />, label: t("forgotPassword.emailLabel"), value: form.email },
  ];

  return (
    <section className="auth-summary" aria-labelledby="register-summary">
      <h2 id="register-summary">{t("register.summary.title")}</h2>
      <dl>
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.icon}{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
