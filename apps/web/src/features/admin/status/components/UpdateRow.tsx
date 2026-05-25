import { useState } from "react";
import { Check, Info, Trash } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { adminInputClass as iS } from "../../components/adminFormStyles";
import { LANG_LABELS } from "../constants";
import type { IncidentUpdate, Langs } from "../types";
import { TranslationFields } from "./TranslationFields";

interface UpdateRowProps {
  upd: IncidentUpdate;
  editMessage: string;
  onEditMessage: (value: string) => void;
  onSaveMessage: () => void;
  savingMessage: boolean;
  translations: Langs;
  onChangeTranslations: (value: Langs) => void;
  onSaveTranslations: () => void;
  savingTranslations: boolean;
  onDelete: () => void;
  saveLabel: string;
  saveTranslationLabel: string;
}

export function UpdateRow({
  upd,
  editMessage,
  onEditMessage,
  onSaveMessage,
  savingMessage,
  translations,
  onChangeTranslations,
  onSaveTranslations,
  savingTranslations,
  onDelete,
  saveLabel,
  saveTranslationLabel,
}: UpdateRowProps) {
  const [expanded, setExpanded] = useState(false);
  const time = new Date(upd.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const date = new Date(upd.createdAt).toLocaleDateString([], { day: "2-digit", month: "short" });

  return (
    <div className="relative pl-6 mb-3">
      <span
        className="absolute left-0 top-1.75 w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center"
        style={{ background: "var(--color-ink-200)", borderColor: "var(--color-border)", zIndex: 1 }}
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--color-primary)" }} />
      </span>

      <div className="flex items-start gap-2 group">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 font-mono text-[9px] leading-tight mb-0.5" style={{ color: "var(--color-txt-3)" }}>
            <span>{time}</span>
            <span style={{ color: "var(--color-txt-4)" }}>·</span>
            <span>{date}</span>
          </div>
          <p className="text-[12px] leading-snug cursor-pointer select-none" style={{ color: "var(--color-txt-1)" }} onClick={() => setExpanded((o) => !o)}>
            {editMessage}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            className="rounded-full p-0.5 transition-colors"
            title="Detalji i prevodi"
            style={{ color: expanded ? "var(--color-primary)" : "var(--color-txt-2)" }}
            onClick={() => setExpanded((o) => !o)}
          >
            <Info size={13} />
          </button>
          <button className="text-red-400 hover:text-red-300 transition-colors" onClick={onDelete}>
            <Trash size={12} />
          </button>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateRows: expanded ? "1fr" : "0fr",
          transition: "grid-template-rows 300ms cubic-bezier(0.4,0,0.2,1)",
        }}
      >
        <div style={{ overflow: "hidden" }}>
          <div className="mt-2 flex flex-col gap-2">
            {Object.entries(LANG_LABELS).some(([k]) => translations[k as keyof Langs]) && (
              <div className="p-2.5" style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
                <div className="font-mono text-[9px] tracking-widest uppercase mb-2" style={{ color: "var(--color-txt-4)" }}>
                  Prevodi
                </div>
                <div className="flex flex-col gap-1.5">
                  {(Object.entries(LANG_LABELS) as [keyof Langs, string][]).map(([k]) =>
                    translations[k] ? (
                      <div key={k} className="flex gap-2 items-start">
                        <span className="font-mono text-[9px] tracking-widest uppercase shrink-0 pt-0.5 w-8" style={{ color: "var(--color-txt-4)" }}>
                          {k === "sr-Cyrl" ? "СР" : k.toUpperCase()}
                        </span>
                        <span className="text-[11px] leading-snug" style={{ color: "var(--color-txt-2)" }}>
                          {translations[k]}
                        </span>
                      </div>
                    ) : null
                  )}
                </div>
              </div>
            )}
            <div className="p-3 flex flex-col gap-2" style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
              <div className="flex items-start gap-2">
                <textarea className={`${iS} flex-1 resize-none text-[11px]`} rows={2} value={editMessage} onChange={(e) => onEditMessage(e.target.value)} />
                <Button
                  variant="primary"
                  size="xs"
                  icon={<Check size={12} />}
                  onClick={onSaveMessage}
                  loading={savingMessage}
                  disabled={!editMessage.trim() || editMessage.trim() === upd.message}
                >
                  {saveLabel}
                </Button>
              </div>
              <TranslationFields original={editMessage || upd.message} value={translations} onChange={onChangeTranslations} />
              <div className="flex justify-end">
                <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSaveTranslations} loading={savingTranslations}>
                  {saveTranslationLabel}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
