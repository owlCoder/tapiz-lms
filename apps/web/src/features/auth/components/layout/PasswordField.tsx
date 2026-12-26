import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff, Lock } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { AuthField } from "./AuthField";

interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "id" | "className"> {
  id: string;
  label: string;
  labelAside?: ReactNode;
  footer?: ReactNode;
  ref?: React.Ref<HTMLInputElement>;
}

/** A password input with its own show and hide button. */
export function PasswordField({ id, label, labelAside, footer, ...input }: PasswordFieldProps) {
  const { t } = useNamespace("auth");
  const [visible, setVisible] = useState(false);

  return (
    <AuthField
      id={id}
      label={label}
      labelAside={labelAside}
      footer={footer}
      icon={<Lock size={18} />}
      action={
        <button type="button" className="auth-field-action" onClick={() => setVisible((value) => !value)} aria-pressed={visible} aria-label={visible ? t("login.hidePassword") : t("login.showPassword")}>
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      }
    >
      <input {...input} id={id} type={visible ? "text" : "password"} className="input-field" />
    </AuthField>
  );
}
