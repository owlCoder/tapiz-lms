import { LogoMark } from "../../../../shared/components/icons";
import { useNamespace } from "../../../../i18n/useNamespace";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;

export default function LoginLeftPanel() {
  const { t } = useNamespace('auth');

  const chips = t("login.leftPanel.chips", { returnObjects: true }) as string[];

  return (
    <div
      className={`
        hidden lg:flex lg:w-[46%] flex-col justify-between relative overflow-hidden
        bg-ink-200
        bg-[linear-gradient(var(--color-border)_1px,transparent_1px),linear-gradient(90deg,var(--color-border)_1px,transparent_1px)]
        bg-size-[24px_24px]
        border-r border-border
      `}
    >
      {/* Cyan top stripe */}
      <div className="absolute top-0 left-0 right-0 h-0.75 bg-primary-300" />

      {/* Brand */}
      <div className="relative z-10 flex items-center gap-3 p-10 animate-fade-in-down">
        <LogoMark size={50} className="bg-primary-900 text-white" />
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
      <div
        className="
          relative z-10 flex-1 flex flex-col justify-center
          py-0 px-10 pb-6 animate-scale-in animate-delay-100
        "
      >
        <div className="text-[11px] font-mono uppercase tracking-wider text-primary-300 mb-4">
          {t("login.leftPanel.kicker")}
        </div>
        <h1
          className="
            font-display text-[52px] font-semibold tracking-tighter leading-none m-0 mb-4
            text-txt-1
          "
        >
          {t("login.leftPanel.line1")}<br />
          {t("login.leftPanel.line2")}<br />
          <span className="text-primary-300">{t("login.leftPanel.line3")}</span>
          {t("login.leftPanel.line4") && <><br />{t("login.leftPanel.line4")}</>}
        </h1>
        <p className="text-txt-2 text-sm max-w-95 leading-relaxed mb-8">
          {t("login.leftPanel.subtitle")}
        </p>

        {/* Stat block */}
        <div
          className="
            border border-border-hi bg-ink-300
            grid grid-cols-3 max-w-115
          "
        >
          {[
            ["ETF · 248 grupa", "142 sesija/dan"],
            ["FON · 91 grupa", "58 sesija/dan"],
            ["PMF · 67 grupa", "34 sesija/dan"],
          ].map(([a, b], i) => (
            <div
              key={i}
              className={`
                p-[14px_16px]
                ${i > 0 ? "border-l border-border" : ""}
              `}
            >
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
        <div className="flex flex-wrap gap-1.5 mt-5">
          {(Array.isArray(chips) ? chips : []).map((f, i) => (
            <span
              key={i}
              className="
                py-1 px-2.5 border border-border-hi
                font-mono text-[10px] tracking-widest uppercase
                text-txt-3 bg-ink-300
              "
            >
              {f}
            </span>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div
        className="
          relative z-10 py-4 px-10 border-t border-border
          flex justify-between items-center animate-fade-in-up animate-delay-300
        "
      >
        <span className="font-mono text-[10px] tracking-[0.15em] text-txt-4">
          {t("login.leftPanel.copyright")}
        </span>
        <span className="flex items-center gap-2 font-mono text-[10px] text-txt-4">
          <span className="w-1.5 h-1.5 bg-good rounded-full animate-pulse" />
          {t("login.leftPanel.status")}
        </span>
      </div>

      {/* Decorative vertical bars */}
      <div
        className="
          absolute right-7 top-1/2 -translate-y-1/2
          flex gap-1 pointer-events-none
        "
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-0.75 bg-primary-300"
            style={{
              height: `${80 + i * 20}px`,
              opacity: 0.12 + i * 0.12,
            }}
          />
        ))}
      </div>
    </div>
  );
}
