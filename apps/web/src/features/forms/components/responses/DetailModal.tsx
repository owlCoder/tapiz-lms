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

export function DetailModal({ response, questions, index, isOwner, onClose, onPrev, onNext, onSave }: DetailModalProps) {
  const { t, i18n } = useTranslation("forms");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, string | string[]>>(() => ({ ...response.answers }));
  const [saving, setSaving] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect */
  useLayoutEffect(() => {
    setEditing(false);
    setDraft({ ...response.answers });
  }, [response]);
  /* eslint-enable react-hooks/set-state-in-effect */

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
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={editing ? undefined : onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
          <div>
            <p className="font-semibold text-gray-900 text-sm">{t("modal.responseTitle", { index: index + 1 })}</p>
            <p className="text-xs text-gray-400 mt-0.5">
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
                className="flex items-center gap-1.5 text-xs font-medium text-primary-600 hover:text-primary-800 px-3 py-1.5 rounded-lg hover:bg-primary-50 transition-colors"
              >
                <Icon.Edit size={13} /> Izmijeni
              </button>
            )}
            {!editing && (
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1.5 hover:bg-gray-100 rounded-lg">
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
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">{q.label}</p>
                    <div className="space-y-1.5">
                      {(q.options ?? []).map(opt => (
                        <label key={opt} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selected.includes(opt)}
                            onChange={() => toggleCheckbox(q.id, opt)}
                            className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                          />
                          <span className="text-sm text-gray-700">{opt}</span>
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
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">{q.label}</p>
                    <select
                      value={strVal}
                      onChange={e => setField(q.id, e.target.value)}
                      className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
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
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">{q.label}</p>
                    <textarea
                      value={(val as string | undefined) ?? ""}
                      onChange={e => setField(q.id, e.target.value)}
                      rows={3}
                      className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300 resize-none"
                    />
                  </div>
                );
              }

              return (
                <div key={q.id}>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">{q.label}</p>
                  <input
                    type={q.type === "number" ? "number" : "text"}
                    value={(val as string | undefined) ?? ""}
                    onChange={e => setField(q.id, e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                  />
                </div>
              );
            }

            // View mode
            const val = response.answers[q.id];
            const display = Array.isArray(val) ? val.filter(Boolean) : val ? [val] : [];
            return (
              <div key={q.id}>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">{q.label}</p>
                {display.length === 0 ? (
                  <p className="text-sm text-gray-300 italic">Bez odgovora</p>
                ) : display.length === 1 ? (
                  isUrl(String(display[0])) ? (
                    <a
                      href={String(display[0])}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-800 hover:underline bg-gray-50 rounded-xl px-3 py-2.5 break-all"
                    >
                      <span>{display[0]}</span>
                      <Icon.ExternalLink size={12} className="shrink-0" />
                    </a>
                  ) : (
                    <p className="text-sm text-gray-800 bg-gray-50 rounded-xl px-3 py-2.5 whitespace-pre-wrap">{display[0]}</p>
                  )
                ) : (
                  <ul className="space-y-1">
                    {display.map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-gray-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary-400 shrink-0" />
                        {isUrl(String(item)) ? (
                          <a
                            href={String(item)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-primary-600 hover:text-primary-800 hover:underline break-all"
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
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 shrink-0">
          {editing ? (
            <>
              <button
                onClick={() => { setEditing(false); setDraft({ ...response.answers }); }}
                className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors px-3 py-1.5 rounded-lg hover:bg-gray-100"
              >
                <Icon.X size={13} /> {t("modal.cancel")}
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-1.5 text-xs font-medium text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-60 transition-colors px-4 py-1.5 rounded-lg"
              >
                {saving ? t("modal.saving") : <><Icon.Check size={13} /> {t("modal.save")}</>}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onPrev ?? undefined}
                disabled={!onPrev}
                className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors px-3 py-1.5 rounded-lg hover:bg-gray-100 disabled:hover:bg-transparent"
              >
                <Icon.ChevronLeft size={14} /> Prethodni
              </button>
              <span className="text-xs text-gray-400">← → navigacija</span>
              <button
                onClick={onNext ?? undefined}
                disabled={!onNext}
                className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors px-3 py-1.5 rounded-lg hover:bg-gray-100 disabled:hover:bg-transparent"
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
