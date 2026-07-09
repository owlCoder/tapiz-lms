import { useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage, type Language } from "../../hooks/useLanguage";

const LANG_KEY = "ev-lang";

interface LangOption {
  value: Language;
  label: string;
  native: string;
  short: string;
}

const OPTIONS: LangOption[] = [
  { value: "sr",      label: "Serbian",   native: "Srpski",   short: "SR" },
  { value: "sr-Cyrl", label: "Serbian",   native: "Српски",   short: "СР" },
  { value: "en",      label: "English",   native: "English",  short: "EN" },
  { value: "hu",      label: "Hungarian", native: "Magyar",   short: "HU" },
  { value: "fr",      label: "French",    native: "Français", short: "FR" },
];

function SuccessAnimation() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-12 px-8">
      <div className="relative flex items-center justify-center" style={{ width: 72, height: 72 }}>
        <svg
          width="72" height="72" viewBox="0 0 72 72"
          fill="none" stroke="var(--color-primary-300)"
          strokeWidth="1.5" strokeLinecap="round"
          style={{ position: "absolute", inset: 0 }}
        >
          <rect
            x="4" y="4" width="64" height="64"
            strokeDasharray="256"
            strokeDashoffset="256"
            style={{ animation: "lp-ring-draw 0.5s cubic-bezier(0.4,0,0.2,1) 0.05s forwards", opacity: 0.7 }}
          />
        </svg>
        <svg
          width="28" height="28" viewBox="0 0 28 28"
          fill="none" stroke="var(--color-primary-300)"
          strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        >
          <polyline
            points="4 14 11 21 24 8"
            strokeDasharray="36"
            strokeDashoffset="36"
            style={{ animation: "lp-check-draw 0.3s cubic-bezier(0.4,0,0.2,1) 0.5s forwards" }}
          />
        </svg>
      </div>
      <p
        className="text-[11px] font-semibold"
        style={{ color: "var(--color-primary-300)", opacity: 0, animation: "lp-fade-in 0.25s ease 0.72s forwards" }}
      >
        Language set
      </p>
      <style>{`
        @keyframes lp-ring-draw  { to { stroke-dashoffset: 0; } }
        @keyframes lp-check-draw { to { stroke-dashoffset: 0; } }
        @keyframes lp-fade-in    { to { opacity: 1; } }
        @keyframes lp-modal-out  {
          0%   { opacity: 1; transform: scale(1) translateY(0); }
          100% { opacity: 0; transform: scale(0.96) translateY(4px); }
        }
        @keyframes lp-backdrop-out { to { opacity: 0; } }
      `}</style>
    </div>
  );
}

type Phase = "pick" | "success" | "gone";

export function LanguagePickerModal() {
  const { setLanguage } = useLanguage();
  const [phase, setPhase] = useState<Phase>(() =>
    localStorage.getItem(LANG_KEY) === null ? "pick" : "gone"
  );
  const [hovered, setHovered] = useState<Language | null>(null);

  if (phase === "gone") return null;

  function pick(lang: Language) {
    setLanguage(lang);
    setPhase("success");
    setTimeout(() => setPhase("gone"), 1100);
  }

  const leaving = phase === "success";

  return createPortal(
    <div
      className="fixed inset-0 z-9999 flex items-center justify-center px-4"
      style={{
        background: "color-mix(in srgb, var(--color-ink-000) 55%, transparent)",
        backdropFilter: "blur(12px)",
        ...(leaving ? { animation: "lp-backdrop-out 0.3s ease 0.78s forwards" } : {}),
      }}
    >
      {/* Grid background overlay on backdrop */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(color-mix(in srgb, var(--color-primary-300) 3%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--color-primary-300) 3%, transparent) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div
        className="relative w-full max-w-110 overflow-hidden rounded-2xl"
        style={{
          background: "var(--color-ink-200)",
          border: "1px solid var(--color-border-hi)",
          borderTop: "2px solid var(--color-primary-300)",
          boxShadow: "0 0 0 1px color-mix(in srgb, var(--color-primary-300) 6%, transparent), 0 24px 64px -12px rgba(0,0,0,0.6)",
          animation: leaving
            ? "lp-modal-out 0.3s cubic-bezier(0.4,0,0.2,1) 0.78s forwards"
            : "var(--animate-scale-in)",
        }}
      >
        {/* Spotlight glow top */}
        <div
          className="absolute top-0 left-0 right-0 pointer-events-none"
          style={{
            height: 120,
            background: "radial-gradient(ellipse 60% 80px at 50% 0%, color-mix(in srgb, var(--color-primary-300) 8%, transparent) 0%, transparent 100%)",
          }}
        />

        {phase === "success" ? (
          <SuccessAnimation />
        ) : (
          <>
            {/* Header */}
            <div className="relative px-6 pt-6 pb-5">
              <div className="flex items-center gap-2 mb-3">
                <span
                  className="rounded-md text-[11px] font-semibold px-1.5 py-0.5"
                  style={{
                    color: "var(--color-primary-300)",
                    border: "1px solid color-mix(in srgb, var(--color-primary-300) 20%, transparent)",
                    background: "color-mix(in srgb, var(--color-primary-300) 6%, transparent)",
                  }}
                >
                  TAPIZ LMS
                </span>
                <div className="flex-1 h-px" style={{ background: "linear-gradient(90deg, color-mix(in srgb, var(--color-primary-300) 20%, transparent), transparent)" }} />
              </div>
              <p className="text-base font-semibold" style={{ color: "var(--color-txt-1)" }}>
                Izaberite jezik
              </p>
              <p className="text-[11px] font-semibold mt-1" style={{ color: "var(--color-txt-3)" }}>
                Choose your language · Выберите язык
              </p>
            </div>

            {/* Divider */}
            <div className="h-px w-full" style={{ background: "linear-gradient(90deg, transparent 0%, var(--color-primary-300) 40%, transparent 100%)", opacity: 0.25 }} />

            {/* Options */}
            <div className="p-2">
              {OPTIONS.map((opt, i) => {
                const isHovered = hovered === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => pick(opt.value)}
                    onMouseEnter={() => setHovered(opt.value)}
                    onMouseLeave={() => setHovered(null)}
                    className="relative w-full flex items-center gap-4 px-4 py-3 text-left"
                    style={{
                      color: isHovered ? "var(--color-txt-1)" : "var(--color-txt-2)",
                      background: isHovered ? "color-mix(in srgb, var(--color-primary-300) 5%, transparent)" : "transparent",
                      borderLeft: isHovered ? "2px solid var(--color-primary-300)" : "2px solid transparent",
                      transition: "all 0.1s ease",
                      animationDelay: `${i * 40}ms`,
                    }}
                  >
                    {/* Short code badge */}
                    <div
                      className="flex items-center justify-center w-8 h-8 shrink-0 rounded-md font-mono text-[11px] font-bold"
                      style={{
                        background: isHovered
                          ? "color-mix(in srgb, var(--color-primary-300) 12%, transparent)"
                          : "color-mix(in srgb, var(--color-primary-300) 6%, transparent)",
                        border: `1px solid color-mix(in srgb, var(--color-primary-300) ${isHovered ? "35%" : "12%"}, transparent)`,
                        color: "var(--color-primary-300)",
                        transition: "all 0.1s ease",
                      }}
                    >
                      {opt.short}
                    </div>

                    {/* Names */}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold leading-tight" style={{ color: "inherit" }}>
                        {opt.native}
                      </div>
                      <div className="text-[11px] font-semibold mt-0.5" style={{ color: "var(--color-txt-3)" }}>
                        {opt.label}
                      </div>
                    </div>

                    {/* Arrow */}
                    <svg
                      className="shrink-0"
                      width="12" height="12" viewBox="0 0 24 24" fill="none"
                      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                      style={{
                        color: "var(--color-primary-300)",
                        opacity: isHovered ? 1 : 0,
                        transform: isHovered ? "translateX(0)" : "translateX(-4px)",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div
              className="px-6 py-3 text-[10px] text-center"
              style={{
                color: "var(--color-txt-4)",
                borderTop: "1px solid var(--color-border)",
                background: "color-mix(in srgb, var(--color-primary-300) 2%, transparent)",
              }}
            >
              Možete promeniti u Podešavanjima · Settings
            </div>
          </>
        )}
      </div>

      <style>{`
        @keyframes lp-ring-draw  { to { stroke-dashoffset: 0; } }
        @keyframes lp-check-draw { to { stroke-dashoffset: 0; } }
        @keyframes lp-fade-in    { to { opacity: 1; } }
        @keyframes lp-modal-out  {
          0%   { opacity: 1; transform: scale(1) translateY(0); }
          100% { opacity: 0; transform: scale(0.96) translateY(4px); }
        }
        @keyframes lp-backdrop-out { to { opacity: 0; } }
      `}</style>
    </div>,
    document.body
  );
}
