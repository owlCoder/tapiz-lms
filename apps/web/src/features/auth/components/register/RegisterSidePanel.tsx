import { Link } from "react-router-dom";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Check } from "@tapizlabs/ui";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";

interface RegisterSidePanelProps {
  step: number;
  stepsCount: number;
  appVersion: string;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function RegisterSidePanel({ step, stepsCount, appVersion }: RegisterSidePanelProps) {
  const { t } = useNamespace("auth");
  const stepTitles = [t("register.steps.study"), t("register.steps.institution"), t("register.steps.personal"), t("register.steps.security")];
  const stepDescriptions = [
    t("register.stepDescriptions.study"),
    t("register.stepDescriptions.institution"),
    t("register.stepDescriptions.personal"),
    t("register.stepDescriptions.security"),
  ];

  return (
    <div className="auth-aside hidden lg:flex lg:w-[46%] lg:flex-col">
      <div className="relative z-10 flex items-center gap-3 p-10 animate-fade-in-down">
        <EcosystemLogoMark variant="lms" size={46} tone="mono" className="text-txt-1" />
        <div>
          <div className="font-display text-[22px] font-bold tracking-tight text-txt-1">Tapiz LMS</div>
          <div className="text-[11px] font-semibold text-txt-4 mt-0.5">RELEASE · v{appVersion}</div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center px-10 pb-6 animate-scale-in animate-delay-100">
        <div className="kicker mb-5 text-primary-300">{t("register.stepIndicator", { current: step + 1, total: stepsCount })}</div>

        <h1 className="mb-3.5 text-[clamp(2.6rem,4vw,3.4rem)] font-display font-bold leading-[0.98] tracking-[-0.04em] text-txt-1">
          {t("register.headline").split(".")[0]}.<br />
          <span className="auth-accent">{t("register.headline").split(".").slice(1).join(".").trim()}</span>
        </h1>

        <p className="mb-8 max-w-95 text-[13px] leading-[1.6] text-txt-2">{t("register.subheadline", { steps: stepsCount - 1 })}</p>

        <div className="auth-card flex max-w-100 flex-col gap-1 p-2">
          {Array.from({ length: stepsCount }).map((_, i) => {
            const done = i < step;
            const current = i === step;

            return (
              <div
                key={i}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${current ? "bg-primary-300/10" : "bg-transparent"}`}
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

      <div className="auth-aside-footer flex items-center justify-between px-10 py-4 animate-fade-in-up animate-delay-300">
        <span className="text-[11px] font-semibold">{t("register.copyright")}</span>

        <Link to="/login" className="border-b border-primary-300 pb-px text-[11px] font-semibold text-primary-300 no-underline">
          {t("register.signIn")}
        </Link>
      </div>
    </div>
  );
}


