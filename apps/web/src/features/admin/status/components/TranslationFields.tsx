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
    <div className="mt-3" style={{ border: "1px solid var(--color-border)" }}>
      <div
        className="px-3 pt-2.5 pb-1.5 font-mono text-[9px] tracking-widest uppercase"
        style={{
          color: "var(--color-txt-4)",
          background: "var(--color-ink-300)",
          borderBottom: "1px solid var(--color-border)",
        }}
      >
        Original (sr): <span style={{ color: "var(--color-txt-3)" }}>{original}</span>
      </div>

      <div className="flex" style={{ background: "var(--color-ink-300)", borderBottom: "1px solid var(--color-border)" }}>
        {LANGS.map((lang) => (
          <button
            key={lang}
            onClick={(e) => {
              e.stopPropagation();
              setActiveTab(lang);
            }}
            className="px-3 py-1.5 font-mono text-[10px] tracking-wider transition-colors"
            style={{
              color: activeTab === lang ? "var(--color-txt-1)" : "var(--color-txt-4)",
              borderBottom: activeTab === lang ? "2px solid var(--color-primary)" : "2px solid transparent",
              background: activeTab === lang ? "var(--color-ink-200)" : "transparent",
            }}
          >
            {lang === "sr-Cyrl" ? "СР" : lang.toUpperCase()}
            {value[lang] ? (
              <span
                className="ml-1 inline-block w-1.5 h-1.5 rounded-full align-middle"
                style={{ background: "var(--color-primary)" }}
              />
            ) : null}
          </button>
        ))}
      </div>

      <div className="p-3" style={{ background: "var(--color-ink-200)" }}>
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
