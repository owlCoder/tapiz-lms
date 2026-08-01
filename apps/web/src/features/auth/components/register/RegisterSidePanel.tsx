import { useNamespace } from "../../../../i18n/useNamespace";
import { Check } from "@tapizlabs/ui";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import "../login/LoginLeftPanel.css";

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
    <aside className="auth-aside auth-aside-reimagined hidden lg:flex lg:w-[46%] lg:flex-col">
      <div className="auth-signal-ambient" aria-hidden="true" />
      <header className="auth-reimagined-brand relative z-10 flex items-center gap-3 px-10 pt-9 animate-fade-in-down">
        <span className="auth-brand-mark grid size-11 place-items-center rounded-2xl">
          <EcosystemLogoMark variant="lms" size={29} tone="mono" />
        </span>
        <div>
          <div className="font-display text-[1.1875rem] font-bold tracking-tight text-white">Tapiz LMS</div>
          <div className="auth-brand-signature mt-0.5 font-mono text-2xs font-semibold uppercase tracking-[0.14em]">A TAPIZ LABS PRODUCT</div>
        </div>
      </header>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-center px-10 py-6">
        <div className="auth-register-signal-scene animate-scale-in animate-delay-100" aria-hidden="true">
          <div className="auth-signal-crosshair" />
          <div className="auth-signal-ring auth-signal-ring-a"><i /><i /><i /></div>
          <div className="auth-signal-ring auth-signal-ring-b"><i /><i /></div>
          <div className="auth-register-core"><span>{pad(step + 1)}</span></div>
        </div>

        <div className="auth-register-signal-deck animate-fade-in-up animate-delay-200">
          <div className="auth-reimagined-kicker font-mono text-3xs font-bold uppercase tracking-[0.18em]">
            <span />{t("register.stepIndicator", { current: step + 1, total: stepsCount })}
          </div>
          <p className="mt-3 text-xs-plus leading-relaxed text-white/60">{t("register.subheadline", { steps: stepsCount })}</p>
          <div className="mt-5 grid gap-1.5">
            {Array.from({ length: stepsCount }).map((_, i) => {
              const done = i < step;
              const current = i === step;

              return (
                <div
                  key={i}
                  className={`auth-register-signal-step flex items-center gap-3 rounded-xl px-3 py-2.5 ${current ? "is-current" : done ? "is-done" : ""}`}
                >
                  <div
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-2xs font-semibold transition-colors ${
                      current ? "bg-white text-slate-900" : done ? "bg-white/10 text-white" : "border border-white/10 text-white/35"
                    }`}
                  >
                    {done ? <Check size={13} /> : pad(i + 1)}
                  </div>

                  <div className="min-w-0">
                    <div className={`text-xs ${current ? "font-semibold text-white" : done ? "font-semibold text-white/75" : "font-normal text-white/40"}`}>
                      {stepTitles[i]}
                    </div>
                    <div className="mt-0.5 text-3xs text-white/35">{stepDescriptions[i]}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <footer className="auth-reimagined-footer relative z-10 mx-10 flex items-center justify-between py-5 font-mono text-3xs font-semibold uppercase tracking-[0.16em] animate-fade-in-up animate-delay-300">
        <span>02 — Onboarding</span>
        <span>{t("register.copyright")}</span>
      </footer>
    </aside>
  );
}
