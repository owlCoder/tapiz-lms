// Modal showing all answers for a single form response.
import { useEffect } from "react";
import { createPortal } from "react-dom";
import * as Icon from "../../../../shared/components/icons";
import { FormResponse } from "../../models/FormResponse";

interface DetailModalProps {
  response: FormResponse;
  questions: { id: number; label: string; type: string; position: number }[];
  index: number;
  onClose: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
}

const isUrl = (value: string) => {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

export function DetailModal({ response, questions, index, onClose, onPrev, onNext }: DetailModalProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && onPrev) onPrev();
      if (e.key === "ArrowRight" && onNext) onNext();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, onPrev, onNext]);

  return createPortal(
    <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
          <div>
            <p className="font-semibold text-gray-900 text-sm">Odgovor #{index + 1}</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {new Date(response.submittedAt).toLocaleString("sr-RS", {
                day: "2-digit", month: "2-digit", year: "numeric",
                hour: "2-digit", minute: "2-digit",
              })}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1.5 hover:bg-gray-100 rounded-lg">
            <Icon.X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {questions.map((q) => {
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
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 shrink-0">
          <button
            onClick={onPrev ?? undefined}
            disabled={!onPrev}
            className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors px-3 py-1.5 rounded-lg hover:bg-gray-100 disabled:hover:bg-transparent"
          >
            <Icon.ChevronLeft size={14} /> Prethodni
          </button>
          <span className="text-xs text-gray-400">? ? navigacija</span>
          <button
            onClick={onNext ?? undefined}
            disabled={!onNext}
            className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors px-3 py-1.5 rounded-lg hover:bg-gray-100 disabled:hover:bg-transparent"
          >
            Sledeci <Icon.ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
