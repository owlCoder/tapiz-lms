import { useNamespace } from "../../../../i18n/useNamespace";

/** How far the registration is, drawn like the weeks of the semester. */
export function RegisterProgress({ step, total }: { step: number; total: number }) {
  const { t } = useNamespace("auth");

  return (
    <div className="auth-progress">
      <p>{t("register.stepHeader", { current: step + 1, total })}</p>
      <span aria-hidden="true" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
        {Array.from({ length: total }, (_, index) => (
          <i key={index} className={index < step ? "is-done" : index === step ? "is-now" : ""} />
        ))}
      </span>
    </div>
  );
}
