import { Link } from "react-router-dom";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Check, LogoMark } from "../../../../shared/components/icons";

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
    <div className="relative hidden overflow-hidden border-r border-border bg-ink-200 lg:flex lg:w-[46%] lg:flex-col bg-[linear-gradient(var(--color-border)_1px,transparent_1px),linear-gradient(90deg,var(--color-border)_1px,transparent_1px)] bg-size-[24px_24px]">
      <div className="relative z-10 flex items-center gap-3 p-10 animate-fade-in-down">
        <LogoMark size={50} className="bg-primary-900 text-white" />
        <div>
          <div className="font-display text-[22px] font-bold tracking-tight text-txt-1">Tapiz LMS</div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-txt-4 mt-0.5">RELEASE · v{appVersion}</div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center px-10 pb-6 animate-scale-in animate-delay-100">
        <div className="kicker mb-5 text-primary-300">{t("register.stepIndicator", { current: step + 1, total: stepsCount })}</div>

        <h1 className="mb-3.5 text-5xl font-display font-semibold leading-[1.05] tracking-[-0.04em] text-txt-1">
          {t("register.headline").split(".")[0]}.<br />
          <span className="text-primary-300">{t("register.headline").split(".").slice(1).join(".").trim()}</span>
        </h1>

        <p className="mb-8 max-w-95 text-[13px] leading-[1.6] text-txt-2">{t("register.subheadline", { steps: stepsCount - 1 })}</p>

        <div className="flex max-w-100 flex-col border border-border-hi">
          {Array.from({ length: stepsCount }).map((_, i) => {
            const done = i < step;
            const current = i === step;

            return (
              <div
                key={i}
                className={`grid grid-cols-[40px_1fr] items-center ${i < stepsCount - 1 ? "border-b border-border" : ""} ${current ? "bg-ink-300" : "bg-transparent"} ${
                  current
                    ? "border-l-[3px] border-l-primary-300"
                    : done
                      ? "border-l-[3px] border-l-signal-400"
                      : "border-l-[3px] border-l-transparent"
                }`}
              >
                <div
                  className={`grid h-10 w-10 place-items-center border-r border-border text-[11px] font-mono ${
                    done ? "text-signal-400" : current ? "text-primary-300" : "text-txt-4"
                  }`}
                >
                  {done ? <Check size={14} /> : pad(i + 1)}
                </div>

                <div className="px-3.5 py-2.5">
                  <div className={`text-xs ${current ? "font-semibold text-txt-1" : done ? "font-semibold text-txt-2" : "font-normal text-txt-3"}`}>
                    {stepTitles[i]}
                  </div>
                  <div className="mt-0.5 text-[10px] text-txt-4 font-mono">{stepDescriptions[i]}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border px-10 py-4 animate-fade-in-up animate-delay-300">
        <span className="text-[10px] tracking-[0.15em] text-txt-4 font-mono">{t("register.copyright")}</span>

        <Link to="/login" className="border-b border-primary-300 pb-px text-[10px] tracking-[0.12em] text-primary-300 no-underline font-mono">
          {t("register.signIn")}
        </Link>
      </div>

      <div className="pointer-events-none absolute right-7 top-1/2 flex -translate-y-1/2 gap-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-0.75 bg-primary-300"
            style={{
              height: 80 + i * 20,
              opacity: 0.12 + i * 0.12,
            }}
          />
        ))}
      </div>
    </div>
  );
}
