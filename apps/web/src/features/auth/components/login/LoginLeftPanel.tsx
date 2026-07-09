import { LogoMark } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;

export default function LoginLeftPanel() {
  const { t } = useNamespace('auth');

  const chips = t("login.leftPanel.chips", { returnObjects: true }) as string[];

  return (
    <div className="auth-aside hidden lg:flex lg:w-[46%] flex-col justify-between">
      {/* Brand */}
      <div className="relative z-10 flex items-center gap-3 p-10 animate-fade-in-down">
        <LogoMark size={46} />
        <div>
          <div className="font-display text-[22px] font-bold tracking-tight text-txt-1">
            Tapiz LMS
          </div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-txt-4 mt-0.5">
            RELEASE · v{APP_VERSION}
          </div>
        </div>
      </div>

      {/* Center pitch */}
      <div className="relative z-10 flex-1 flex flex-col justify-center px-10 pb-6 animate-scale-in animate-delay-100">
        <div className="text-[11px] font-bold uppercase tracking-wider text-txt-3 mb-4">
          {t("login.leftPanel.kicker")}
        </div>
        <h1 className="font-display text-[clamp(2.6rem,4vw,3.4rem)] font-bold tracking-[-0.04em] leading-[0.98] m-0 mb-4 text-txt-1">
          {t("login.leftPanel.line1")}<br />
          {t("login.leftPanel.line2")}<br />
          <span className="auth-accent">{t("login.leftPanel.line3")}</span>
          {t("login.leftPanel.line4") && <><br />{t("login.leftPanel.line4")}</>}
        </h1>
        <p className="text-txt-2 text-sm max-w-95 leading-relaxed mb-8">
          {t("login.leftPanel.subtitle")}
        </p>

        {/* Stat block */}
        <div className="auth-card grid grid-cols-3 max-w-115">
          {[
            ["ETF · 248 grupa", "142 sesija/dan"],
            ["FON · 91 grupa", "58 sesija/dan"],
            ["PMF · 67 grupa", "34 sesija/dan"],
          ].map(([a, b], i) => (
            <div key={i} className={`px-4 py-3.5 ${i > 0 ? "border-l border-border" : ""}`}>
              <div className="font-display font-semibold text-[13px] text-txt-1">
                {a}
              </div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-txt-4 mt-1">
                {b}
              </div>
            </div>
          ))}
        </div>

        {/* Feature chips */}
        <div className="flex flex-wrap gap-2 mt-5">
          {(Array.isArray(chips) ? chips : []).map((f, i) => (
            <span key={i} className="auth-chip">{f}</span>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="relative z-10 py-4 px-10 border-t border-border flex justify-between items-center animate-fade-in-up animate-delay-300">
        <span className="text-[11px] font-semibold tracking-wide text-txt-3">
          {t("login.leftPanel.copyright")}
        </span>
        <span className="flex items-center gap-2 text-[11px] font-semibold tracking-wide text-txt-3">
          <span className="w-1.5 h-1.5 bg-good rounded-full animate-pulse" />
          {t("login.leftPanel.status")}
        </span>
      </div>
    </div>
  );
}
