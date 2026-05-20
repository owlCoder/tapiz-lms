import { useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage, type Language } from "../../../contexts/LanguageContext";

const LANG_KEY = "ev-lang";

interface LangOption {
  value: Language;
  label: string;
  native: string;
  short: string;
}

const OPTIONS: LangOption[] = [
  { value: "sr",      label: "Serbian",            native: "Srpski",    short: "SR" },
  { value: "sr-Cyrl", label: "Serbian",            native: "Српски",    short: "СР" },
  { value: "en",      label: "English",            native: "English",   short: "EN" },
  { value: "hu",      label: "Hungarian",          native: "Magyar",    short: "HU" },
  { value: "fr",      label: "French",             native: "Français",  short: "FR" },
];

// Face-ID-style success: animated ring + checkmark drawing itself in
function SuccessAnimation() {
  return (
    <div className="flex flex-col items-center justify-center gap-5 py-10 px-6">
      <div className="relative flex items-center justify-center" style={{ width: 88, height: 88 }}>
        {/* Outer ring — draws clockwise */}
        <svg
          width="88" height="88" viewBox="0 0 88 88"
          fill="none" stroke="var(--color-primary-300)"
          strokeWidth="2" strokeLinecap="round"
          style={{ position: "absolute", inset: 0 }}
        >
          <circle
            cx="44" cy="44" r="40"
            strokeDasharray="251.2"
            strokeDashoffset="251.2"
            style={{
              animation: "lang-ring-draw 0.55s cubic-bezier(0.4,0,0.2,1) 0.05s forwards",
              opacity: 0.85,
            }}
          />
        </svg>
        {/* Corner arcs — Face ID feel, subtle */}
        <svg
          width="88" height="88" viewBox="0 0 88 88"
          fill="none" stroke="var(--color-primary-300)"
          strokeWidth="1.5" strokeLinecap="round"
          style={{ position: "absolute", inset: 0, opacity: 0.3 }}
        >
          <path d="M24 8 Q8 8 8 24" />
          <path d="M64 8 Q80 8 80 24" />
          <path d="M8 64 Q8 80 24 80" />
          <path d="M80 64 Q80 80 64 80" />
        </svg>
        {/* Checkmark — draws in after ring */}
        <svg
          width="36" height="36" viewBox="0 0 36 36"
          fill="none" stroke="var(--color-primary-300)"
          strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"
        >
          <polyline
            points="6 18 14 26 30 10"
            strokeDasharray="40"
            strokeDashoffset="40"
            style={{
              animation: "lang-check-draw 0.35s cubic-bezier(0.4,0,0.2,1) 0.55s forwards",
            }}
          />
        </svg>
      </div>
      <p
        className="font-mono text-xs tracking-wide"
        style={{
          color: "var(--color-primary-300)",
          opacity: 0,
          animation: "lang-fade-in 0.3s ease 0.75s forwards",
        }}
      >
        Language set
      </p>

      <style>{`
        @keyframes lang-ring-draw {
          to { stroke-dashoffset: 0; }
        }
        @keyframes lang-check-draw {
          to { stroke-dashoffset: 0; }
        }
        @keyframes lang-fade-in {
          to { opacity: 1; }
        }
        @keyframes lang-modal-out {
          0%   { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(0.94); }
        }
        @keyframes lang-backdrop-out {
          to { opacity: 0; }
        }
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

  if (phase === "gone") return null;

  function pick(lang: Language) {
    setLanguage(lang);
    setPhase("success");
    // let the animation play (~1.1s total), then unmount
    setTimeout(() => setPhase("gone"), 1150);
  }

  const leaving = phase === "success";

  return createPortal(
    <div
      className="fixed inset-0 z-9999 flex items-center justify-center px-4"
      style={{
        background: "rgba(5,6,8,0.4)",
        backdropFilter: "blur(8px)",
        ...(leaving ? { animation: "lang-backdrop-out 0.35s ease 0.8s forwards" } : {}),
      }}
    >
      <div
        className="w-full max-w-sm overflow-hidden"
        style={{
          background: "var(--color-ink-200)",
          border: "1px solid var(--color-border-hi)",
          borderTop: "2px solid var(--color-primary-300)",
          boxShadow: "0 16px 48px -8px rgba(0,0,0,0.45)",
          animation: leaving
            ? "lang-modal-out 0.35s cubic-bezier(0.4,0,0.2,1) 0.8s forwards"
            : "var(--animate-scale-in)",
        }}
      >
        {phase === "success" ? (
          <SuccessAnimation />
        ) : (
          <>
            {/* Header */}
            <div className="px-6 pt-6 pb-5">
              <div className="font-mono text-[9px] tracking-[.2em] uppercase mb-2" style={{ color: "var(--color-primary-300)" }}>
                TAPIZ LMS
              </div>
              <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
                Choose your language
              </p>
              <p className="font-mono text-xs mt-1" style={{ color: "var(--color-txt-3)" }}>
                Izaberite jezik · Выберите язык
              </p>
            </div>

            {/* Divider */}
            <div className="h-px w-full" style={{ background: "linear-gradient(90deg, transparent, var(--color-primary-300), transparent)" }} />

            {/* Options */}
            <div className="p-3 flex flex-col gap-1">
              {OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => pick(opt.value)}
                  className="w-full flex items-center gap-3.5 px-3.5 py-3 text-left transition-colors duration-100"
                  style={{ color: "var(--color-txt-2)", background: "transparent" }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.background = "rgba(94,231,255,0.06)";
                    (e.currentTarget as HTMLElement).style.color = "var(--color-primary-300)";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.background = "transparent";
                    (e.currentTarget as HTMLElement).style.color = "var(--color-txt-2)";
                  }}
                >
                  <div
                    className="flex items-center justify-center w-9 h-9 shrink-0 font-mono text-xs font-bold"
                    style={{
                      background: "rgba(94,231,255,0.08)",
                      border: "1px solid rgba(94,231,255,0.15)",
                      color: "var(--color-primary-300)",
                    }}
                  >
                    {opt.short}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold" style={{ color: "inherit" }}>
                      {opt.native}
                    </div>
                    <div className="font-mono text-[10px] mt-0.5" style={{ color: "var(--color-txt-3)" }}>
                      {opt.label}
                    </div>
                  </div>
                  <svg
                    className="shrink-0 ml-auto"
                    width="13" height="13" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                    style={{ color: "var(--color-primary-300)", opacity: 0.6 }}
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              ))}
            </div>

            <div className="px-6 pb-5 font-mono text-[10px] text-center" style={{ color: "var(--color-txt-3)" }}>
              You can change this later in Settings
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
