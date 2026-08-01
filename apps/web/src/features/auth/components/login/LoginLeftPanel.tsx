import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import { useNamespace } from "../../../../i18n/useNamespace";
import "./LoginLeftPanel.css";

export default function LoginLeftPanel() {
  const { t } = useNamespace("auth");

  return (
    <aside className="auth-aside auth-aside-reimagined hidden lg:flex lg:w-[46%] flex-col">
      <div className="auth-signal-ambient" aria-hidden="true" />

      <header className="auth-reimagined-brand relative z-10 flex items-center gap-3 px-10 pt-9 animate-fade-in-down">
        <span className="auth-brand-mark grid size-11 place-items-center rounded-2xl">
          <EcosystemLogoMark variant="lms" size={29} tone="mono" />
        </span>
        <div>
          <div className="font-display text-[1.1875rem] font-bold tracking-tight text-white">Tapiz LMS</div>
          <div className="auth-brand-signature mt-0.5 font-mono text-2xs font-semibold uppercase tracking-[0.14em]">
            A TAPIZ LABS PRODUCT
          </div>
        </div>
      </header>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-center px-10 py-6">
        <div className="auth-signal-scene animate-scale-in animate-delay-100" aria-hidden="true">
          <div className="auth-signal-crosshair" />
          <div className="auth-signal-ring auth-signal-ring-a"><i /><i /><i /></div>
          <div className="auth-signal-ring auth-signal-ring-b"><i /><i /></div>
          <div className="auth-signal-ring auth-signal-ring-c"><i /></div>

          <div className="auth-signal-core">
            <span className="auth-signal-core-glow" />
            <span className="auth-signal-core-mark">
              <EcosystemLogoMark variant="lms" size={34} tone="mono" />
            </span>
          </div>

          <div className="auth-signal-card auth-signal-card-a"><span>08:15</span><i /><i /><b /></div>
          <div className="auth-signal-card auth-signal-card-b"><span>04 / 06</span><i /><b /><i /></div>
          <div className="auth-signal-card auth-signal-card-c"><span>92%</span><b /><i /><i /></div>
          <div className="auth-signal-beacon auth-signal-beacon-a" />
          <div className="auth-signal-beacon auth-signal-beacon-b" />
        </div>

        <div className="auth-reimagined-copy animate-fade-in-up animate-delay-200">
          <div className="auth-reimagined-kicker font-mono text-3xs font-bold uppercase tracking-[0.18em]">
            <span />{t("login.leftPanel.kicker")}
          </div>
          <p className="mt-3 max-w-105 text-sm leading-[1.65]">{t("login.leftPanel.subtitle")}</p>
        </div>
      </div>

      <footer className="auth-reimagined-footer relative z-10 mx-10 flex items-center justify-between py-5 font-mono text-3xs font-semibold uppercase tracking-[0.16em] animate-fade-in-up animate-delay-300">
        <span>01 — LMS</span>
        <span>Tapiz / 2026</span>
      </footer>
    </aside>
  );
}