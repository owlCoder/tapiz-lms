import { useState } from "react";
import { adminInputClass as iS, adminLabelClass as lS } from "../../components/adminFormStyles";
import { LANG_LABELS, LANGS } from "../constants";
import type { Langs } from "../types";

interface TranslationFieldsProps {
  original: string;
  value: Langs;
  onChange: (value: Langs) => void;
}

export function TranslationFields({ original, value, onChange }: TranslationFieldsProps) {
  const [activeTab, setActiveTab] = useState<keyof Langs>("en");

  return (
    <div className="mt-3 border border-border">
      <div className="px-3 pt-2.5 pb-1.5 font-mono text-[9px] tracking-widest uppercase text-txt-4 bg-ink-300 border-b border-border">
        Original (sr): <span className="text-txt-3">{original}</span>
      </div>

      <div className="flex bg-ink-300 border-b border-border">
        {LANGS.map((lang) => (
          <button
            key={lang}
            onClick={(e) => {
              e.stopPropagation();
              setActiveTab(lang);
            }}
            className={`px-3 py-1.5 font-mono text-[10px] tracking-wider transition-colors border-b-2 ${
              activeTab === lang
                ? "text-txt-1 border-primary-300 bg-ink-200"
                : "text-txt-4 border-transparent bg-transparent"
            }`}
          >
            {lang === "sr-Cyrl" ? "СР" : lang.toUpperCase()}
            {value[lang] ? <span className="ml-1 inline-block size-1.5 rounded-full align-middle bg-primary-300" /> : null}
          </button>
        ))}
      </div>

      <div className="p-3 bg-ink-200">
        <label className={lS}>{LANG_LABELS[activeTab]}</label>
        <input
          className={iS}
          placeholder={`${LANG_LABELS[activeTab]} prevod…`}
          value={value[activeTab] ?? ""}
          onChange={(e) => onChange({ ...value, [activeTab]: e.target.value })}
        />
      </div>
    </div>
  );
}
