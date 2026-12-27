import type { Language } from "../../../hooks/useLanguage";

/** A small flag beside a language code. National colours, so they are written here as they are. */
export function LanguageFlag({ language }: { language: Language }) {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true" className="shrink-0 overflow-hidden rounded-xs ring-1 ring-black/15">
      {(language === "sr" || language === "sr-Cyrl") && <><rect width="18" height="4" fill="#c6363c" /><rect y="4" width="18" height="4" fill="#0c4076" /><rect y="8" width="18" height="4" fill="#fff" /></>}
      {language === "hu" && <><rect width="18" height="4" fill="#ce2939" /><rect y="4" width="18" height="4" fill="#fff" /><rect y="8" width="18" height="4" fill="#477050" /></>}
      {language === "fr" && <><rect width="6" height="12" fill="#0055a4" /><rect x="6" width="6" height="12" fill="#fff" /><rect x="12" width="6" height="12" fill="#ef4135" /></>}
      {language === "en" && (
        <>
          <rect width="18" height="12" fill="#012169" />
          <path d="M0 0L18 12M18 0L0 12" stroke="#fff" strokeWidth="2.4" />
          <path d="M9 0V12M0 6H18" stroke="#fff" strokeWidth="4" />
          <path d="M9 0V12M0 6H18" stroke="#c8102e" strokeWidth="2.2" />
        </>
      )}
    </svg>
  );
}
