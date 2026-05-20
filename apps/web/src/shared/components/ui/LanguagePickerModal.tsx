import { useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage, type Language } from "../../../contexts/LanguageContext";

const LANG_KEY = "ev-lang";

interface LangOption {
  value: Language;
  label: string;
  native: string;
  flag: string;
}

const OPTIONS: LangOption[] = [
  { value: "sr",      label: "Serbian (Latin)",   native: "Srpski",   flag: "🇷🇸" },
  { value: "sr-Cyrl", label: "Serbian (Cyrillic)", native: "Српски",   flag: "🇷🇸" },
  { value: "en",      label: "English",            native: "English",  flag: "🇬🇧" },
];

export function LanguagePickerModal() {
  const { setLanguage } = useLanguage();
  const [visible] = useState(() => localStorage.getItem(LANG_KEY) === null);

  if (!visible) return null;

  function pick(lang: Language) {
    setLanguage(lang);
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(4px)" }}
    >
      <div
        className="w-full max-w-sm bg-ink-200 border border-border"
        style={{ animation: "var(--animate-fade-in-up)" }}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-border">
          <div className="font-mono text-[9px] tracking-[.2em] uppercase text-primary-300 mb-1">
            TAPIZ LMS
          </div>
          <div className="font-display font-bold text-base text-txt-1">
            Choose your language
          </div>
          <div className="font-mono text-xs text-txt-4 mt-0.5">
            Izaberite jezik · Выберите язык
          </div>
        </div>

        {/* Options */}
        <div className="p-3 flex flex-col gap-2">
          {OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => pick(opt.value)}
              className="w-full flex items-center gap-4 px-4 py-3.5 border border-border bg-ink-300 hover:border-primary-400 hover:bg-ink-400 transition-colors text-left group"
            >
              <span className="text-2xl shrink-0">{opt.flag}</span>
              <div className="min-w-0">
                <div className="font-display font-semibold text-sm text-txt-1 group-hover:text-primary-300 transition-colors">
                  {opt.native}
                </div>
                <div className="font-mono text-[10px] text-txt-4 mt-0.5">
                  {opt.label}
                </div>
              </div>
              <svg className="ml-auto text-txt-4 group-hover:text-primary-300 transition-colors shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          ))}
        </div>

        <div className="px-6 pb-4 font-mono text-[10px] text-txt-4 text-center">
          You can change this later in Settings
        </div>
      </div>
    </div>,
    document.body
  );
}
