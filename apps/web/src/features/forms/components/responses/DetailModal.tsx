// Modal showing all answers for a single form response, with optional edit mode for the form owner.
import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";
import { FormResponse } from "../../models/FormResponse";

interface Question {
  id: number;
  label: string;
  type: string;
  required: boolean;
  options?: string[];
  position: number;
}

interface DetailModalProps {
  response: FormResponse;
  questions: Question[];
  index: number;
  isOwner?: boolean;
  defaultEditing?: boolean;
  onClose: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
  onSave?: (responseId: number, answers: Record<string, string | string[]>) => Promise<void>;
}

const isUrl = (value: string) => {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const INPUT = {
  background: "var(--color-ink-300)",
  border: "1px solid var(--color-border-hi)",
  color: "var(--color-txt-1)",
  borderRadius: 0,
  padding: "0.4rem 0.625rem",
  fontSize: "0.875rem",
  width: "100%",
  outline: "none",
} as const;

export function DetailModal({ response, questions, index, isOwner, defaultEditing, onClose, onPrev, onNext, onSave }: DetailModalProps) {
  const { t, i18n } = useTranslation("forms");
  const [editing, setEditing] = useState(defaultEditing ?? false);
  const [draft, setDraft] = useState<Record<string, string | string[]>>(() => ({ ...response.answers }));
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    setDraft({ ...response.answers });
  }, [response]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (editing) { setEditing(false); setDraft({ ...response.answers }); }
        else onClose();
      }
      if (!editing && e.key === "ArrowLeft" && onPrev) onPrev();
      if (!editing && e.key === "ArrowRight" && onNext) onNext();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, onPrev, onNext, editing, response.answers]);

  const handleSave = async () => {
    if (!onSave) return;
    setSaving(true);
    try {
      await onSave(response.id, draft);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const setField = (qId: number, value: string | string[]) => {
    setDraft(prev => ({ ...prev, [qId]: value }));
  };

  const toggleCheckbox = (qId: number, option: string) => {
    const current = (draft[qId] as string[] | undefined) ?? [];
    setDraft(prev => ({
      ...prev,
      [qId]: current.includes(option) ? current.filter(o => o !== option) : [...current, option],
    }));
  };

  return createPortal(
    <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={editing ? undefined : onClose} />
      <div
        className="relative flex flex-col w-full max-w-lg max-h-[90vh]"
        style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)" }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ borderBottom: "1px solid var(--color-border)" }}
        >
          <div>
            <p className="font-semibold text-sm" style={{ color: "var(--color-txt-1)" }}>
              {t("modal.responseTitle", { index: index + 1 })}
            </p>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-txt-4)" }}>
              {new Date(response.submittedAt).toLocaleString(i18n.language, {
                day: "2-digit", month: "2-digit", year: "numeric",
                hour: "2-digit", minute: "2-digit",
              })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isOwner && onSave && !editing && (
              <button
                onClick={() => { setDraft({ ...response.answers }); setEditing(true); }}
                className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 transition-colors"
                style={{ color: "var(--color-primary-400)", border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}
              >
                <Icon.Edit size={13} /> {t("modal.edit")}
              </button>
            )}
            {!editing && (
              <button
                onClick={onClose}
                className="p-1.5 transition-colors"
                style={{ color: "var(--color-txt-3)" }}
              >
                <Icon.X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {questions.map((q) => {
            if (editing) {
              const val = draft[q.id];

              if (q.type === "checkbox") {
                const selected = (val as string[] | undefined) ?? [];
                return (
                  <div key={q.id}>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-txt-4)" }}>{q.label}</p>
                    <div className="space-y-1.5">
                      {(q.options ?? []).map(opt => (
                        <label key={opt} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selected.includes(opt)}
                            onChange={() => toggleCheckbox(q.id, opt)}
                            style={{ accentColor: "var(--color-primary-400)" }}
                          />
                          <span className="text-sm" style={{ color: "var(--color-txt-2)" }}>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              }

              if (q.type === "radio" || q.type === "select") {
                const strVal = (val as string | undefined) ?? "";
                return (
                  <div key={q.id}>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-txt-4)" }}>{q.label}</p>
                    <select
                      value={strVal}
                      onChange={e => setField(q.id, e.target.value)}
                      style={INPUT}
                    >
                      <option value="">— odaberi —</option>
                      {(q.options ?? []).map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (q.type === "textarea") {
                return (
                  <div key={q.id}>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-txt-4)" }}>{q.label}</p>
                    <textarea
                      value={(val as string | undefined) ?? ""}
                      onChange={e => setField(q.id, e.target.value)}
                      rows={3}
                      style={{ ...INPUT, resize: "none" }}
                    />
                  </div>
                );
              }

              return (
                <div key={q.id}>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-txt-4)" }}>{q.label}</p>
                  <input
                    type={q.type === "number" ? "number" : "text"}
                    value={(val as string | undefined) ?? ""}
                    onChange={e => setField(q.id, e.target.value)}
                    style={INPUT}
                  />
                </div>
              );
            }

            // View mode
            const val = response.answers[q.id];
            const display = Array.isArray(val) ? val.filter(Boolean) : val ? [val] : [];
            return (
              <div key={q.id}>
                <p className="text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: "var(--color-txt-4)" }}>{q.label}</p>
                {display.length === 0 ? (
                  <p className="text-sm italic" style={{ color: "var(--color-txt-4)" }}>Bez odgovora</p>
                ) : display.length === 1 ? (
                  isUrl(String(display[0])) ? (
                    <a
                      href={String(display[0])}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-sm break-all px-3 py-2.5"
                      style={{ color: "var(--color-primary-400)", background: "var(--color-ink-300)", borderLeft: "2px solid var(--color-primary-600)" }}
                    >
                      <span>{display[0]}</span>
                      <Icon.ExternalLink size={12} className="shrink-0" />
                    </a>
                  ) : (
                    <p
                      className="text-sm px-3 py-2.5 whitespace-pre-wrap"
                      style={{ color: "var(--color-txt-1)", background: "var(--color-ink-300)", borderLeft: "2px solid var(--color-border-hi)" }}
                    >
                      {display[0]}
                    </p>
                  )
                ) : (
                  <ul className="space-y-1">
                    {display.map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm" style={{ color: "var(--color-txt-1)" }}>
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "var(--color-primary-400)" }} />
                        {isUrl(String(item)) ? (
                          <a
                            href={String(item)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 break-all"
                            style={{ color: "var(--color-primary-400)" }}
                          >
                            <span>{item}</span>
                            <Icon.ExternalLink size={11} className="shrink-0" />
                          </a>
                        ) : item}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between px-5 py-3 shrink-0"
          style={{ borderTop: "1px solid var(--color-border)" }}
        >
          {editing ? (
            <>
              <button
                onClick={() => { setEditing(false); setDraft({ ...response.answers }); }}
                className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 transition-colors"
                style={{ color: "var(--color-txt-3)" }}
              >
                <Icon.X size={13} /> {t("modal.cancel")}
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-1.5 text-xs font-medium px-4 py-1.5 disabled:opacity-60 transition-colors"
                style={{ background: "var(--color-primary-600)", color: "#fff" }}
              >
                {saving ? t("modal.saving") : <><Icon.Check size={13} /> {t("modal.save")}</>}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onPrev ?? undefined}
                disabled={!onPrev}
                className="flex items-center gap-1.5 text-xs font-medium disabled:opacity-30 disabled:cursor-not-allowed transition-colors px-3 py-1.5"
                style={{ color: "var(--color-txt-3)" }}
              >
                <Icon.ChevronLeft size={14} /> Prethodni
              </button>
              <span className="text-xs" style={{ color: "var(--color-txt-4)" }}>← → navigacija</span>
              <button
                onClick={onNext ?? undefined}
                disabled={!onNext}
                className="flex items-center gap-1.5 text-xs font-medium disabled:opacity-30 disabled:cursor-not-allowed transition-colors px-3 py-1.5"
                style={{ color: "var(--color-txt-3)" }}
              >
                Sledeći <Icon.ChevronRight size={14} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
