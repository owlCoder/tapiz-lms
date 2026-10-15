import { useNamespace } from "../../../../i18n/useNamespace";
import { Check } from "@tapizlabs/ui";
import { AuthAsideShell } from "../aside";

interface RegisterSidePanelProps {
  step: number;
  stepsCount: number;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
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
    <AuthAsideShell copyright={t("register.copyright")}>
      <span className="auth-aside-v2-eyebrow auth-aside-v2-reveal">{t("register.stepIndicator", { current: step + 1, total: stepsCount })}</span>

      <h1 className="auth-aside-v2-headline auth-aside-v2-reveal">{t("register.headline")}</h1>

      <p className="auth-aside-v2-lede auth-aside-v2-reveal">{t("register.subheadline", { steps: stepsCount })}</p>

      <ol className="auth-register-steps auth-aside-v2-reveal">
        {Array.from({ length: stepsCount }).map((_, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={i} className={`auth-register-step${current ? " is-current" : done ? " is-done" : ""}`}>
              <span className="auth-register-step-badge">{done ? <Check size={13} /> : pad(i + 1)}</span>
              <span className="min-w-0">
                <span className="auth-register-step-title">{stepTitles[i]}</span>
                <span className="auth-register-step-desc">{stepDescriptions[i]}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </AuthAsideShell>
  );
}
