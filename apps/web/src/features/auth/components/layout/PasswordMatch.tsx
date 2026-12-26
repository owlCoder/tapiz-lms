import { CheckCircle, Info } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

/** Says under the second password field whether the two agree. */
export function PasswordMatch({ password, confirmation }: { password: string; confirmation: string }) {
  const { t } = useNamespace("auth");
  if (!confirmation) return null;
  const matches = password === confirmation;

  return (
    <p className={`mt-1.5 flex items-center gap-1.5 text-xs font-semibold ${matches ? "text-good" : "text-warn"}`} role="status">
      {matches ? <CheckCircle size={14} /> : <Info size={14} />}
      {matches ? t("resetPassword.match") : t("resetPassword.noMatch")}
    </p>
  );
}
