import { useNamespace } from "../../../../i18n/useNamespace";
import { ExampleAgenda } from "../../../../shared/components/ui/ExampleAgenda";

/** What the product is about, next to the sign-in form, with invented example days. */
export function AuthAside() {
  const { t } = useNamespace("auth");

  return (
    <>
      <p className="auth-hero">{t("aside.title")}</p>
      <p className="auth-lede">{t("aside.lede")}</p>
      <div className="auth-demo">
        <ExampleAgenda />
      </div>
    </>
  );
}
