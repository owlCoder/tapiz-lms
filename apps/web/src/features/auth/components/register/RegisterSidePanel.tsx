import { useNamespace } from "../../../../i18n/useNamespace";
import { Check } from "@tapizlabs/ui";
import { StativeMark } from "../../../../shared/components/ui/StativeMark";

interface RegisterSidePanelProps {
  step: number;
  stepsCount: number;
}

export function RegisterSidePanel({ step, stepsCount }: RegisterSidePanelProps) {
  const { t } = useNamespace("auth");
  const stepTitles = [t("register.steps.institution"), t("register.steps.study"), t("register.steps.personal"), t("register.steps.security")];
  const stepDescriptions = [
    t("register.stepDescriptions.institution"),
    t("register.stepDescriptions.study"),
    t("register.stepDescriptions.personal"),
    t("register.stepDescriptions.security"),
  ];

  return (
    <>
      <span className="auth-watermark" aria-hidden="true"><StativeMark size={340} /></span>
      <p className="auth-hero">{t("register.headline")}</p>
      <p className="auth-lede">{t("register.subheadline", { steps: stepsCount })}</p>

      <ol className="auth-steps">
        {Array.from({ length: stepsCount }).map((_, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={i} aria-current={current ? "step" : undefined} className={current ? "is-current" : done ? "is-done" : ""}>
              <span className="auth-step-no">{done ? <Check size={13} /> : i + 1}</span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">{stepTitles[i]}</span>
                <span className="block text-xs">{stepDescriptions[i]}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </>
  );
}
