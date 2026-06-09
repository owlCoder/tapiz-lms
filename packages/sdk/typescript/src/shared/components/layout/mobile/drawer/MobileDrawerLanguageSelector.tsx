import type { Language } from "../../../../../shared/hooks/useLanguage";

interface LanguageOption {
  value: Language;
  label: string;
  short: string;
}

interface MobileDrawerLanguageSelectorProps {
  label: string;
  options: LanguageOption[];
  activeLanguage: Language;
  onLanguageChange: (language: Language) => void;
}

export function MobileDrawerLanguageSelector({
  label,
  options,
  activeLanguage,
  onLanguageChange,
}: MobileDrawerLanguageSelectorProps) {
  return (
    <div className="mt-4 px-4">
      <div className="flex items-center gap-1.5 pb-2">
        <p className="font-mono text-[10px] font-semibold tracking-widest text-txt-3 uppercase">
          {label}
        </p>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {options.map((option) => {
          const active = option.value === activeLanguage;
          return (
            <button
              key={option.value}
              onClick={() => onLanguageChange(option.value)}
              className={`flex flex-col items-center gap-1 border px-1 py-2.5 transition-colors duration-150 active:scale-95 ${
                active
                  ? "border-primary-300 bg-primary-300/10 text-primary-300"
                  : "border-border bg-ink-200 text-txt-3"
              }`}
            >
              <span className="font-mono text-xs font-bold">{option.short}</span>
              <span className={`font-mono text-[10px] ${active ? "text-primary-300" : "text-txt-4"}`}>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
