import { useNamespace } from "../../../../i18n/useNamespace";
import { Check } from "@tapizlabs/ui";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import { LmsAuthBackdrop } from "../LmsAuthBackdrop";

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
    <div className="auth-aside hidden lg:flex lg:w-[46%] lg:flex-col">
      <LmsAuthBackdrop />
      <div className="relative z-10 flex items-center gap-3 p-10 animate-fade-in-down">
        <EcosystemLogoMark variant="lms" size={38} tone="mono" className="text-txt-1" />
        <div>
          <div className="font-display text-[19px] font-bold tracking-tight text-txt-1">Tapiz LMS</div>
          <div className="mt-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary-300">A TAPIZ LABS PRODUCT</div>
        </div>
      </div>

      <div className="auth-register-pitch relative z-10 flex flex-1 flex-col justify-center px-10 pb-8 animate-scale-in animate-delay-100">
        <div className="kicker mb-4 font-mono text-[10px] uppercase tracking-[0.16em] text-primary-300">{t("register.stepIndicator", { current: step + 1, total: stepsCount })}</div>

        <h1 className="mb-4 max-w-110 font-display text-[clamp(2.5rem,4vw,3.7rem)] font-bold leading-[0.94] tracking-[-0.055em] text-txt-1">
          {t("register.headline").split(".")[0]}.<br />
          <span className="auth-accent">{t("register.headline").split(".").slice(1).join(".").trim()}</span>
        </h1>

        <p className="mb-7 max-w-105 text-[13px] leading-[1.65] text-txt-2">{t("register.subheadline", { steps: stepsCount })}</p>

        <div className="auth-register-steps flex max-w-110 flex-col gap-1 p-1.5">
          {Array.from({ length: stepsCount }).map((_, i) => {
            const done = i < step;
            const current = i === step;

            return (
              <div
                key={i}
                className={`auth-register-step flex items-center gap-3 rounded-[10px] px-3 py-2.5 transition-colors ${current ? "is-current" : done ? "is-done" : ""}`}
              >
                <div
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold transition-colors ${
                    current
                      ? "bg-primary-300 text-white"
                      : done
                        ? "bg-primary-300/15 text-primary-300"
                        : "border border-border text-txt-4"
                  }`}
                >
                  {done ? <Check size={13} /> : pad(i + 1)}
                </div>

                <div className="min-w-0">
                  <div className={`text-xs ${current ? "font-semibold text-txt-1" : done ? "font-semibold text-txt-2" : "font-normal text-txt-3"}`}>
                    {stepTitles[i]}
                  </div>
                  <div className="mt-0.5 text-[10px] text-txt-4">{stepDescriptions[i]}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="auth-aside-footer flex items-center justify-between px-10 py-3 animate-fade-in-up animate-delay-300">
        <span className="auth-footer-identity">
          <EcosystemLogoMark variant="lms" size={25} tone="mono" />
          <span><strong>Tapiz LMS</strong><small>{t("register.copyright")}</small></span>
        </span>
      </div>
    </div>
  );
}
