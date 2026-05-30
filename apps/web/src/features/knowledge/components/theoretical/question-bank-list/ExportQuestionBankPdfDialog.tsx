import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { Pdf, X, Download } from "../../../../../shared/components/icons";
import type { QuestionDetailDto } from "../../../models/QuestionBank";

interface Props {
  bankName: string;
  questions: QuestionDetailDto[];
  loading: boolean;
  onConfirm: (selectedIds: number[], title: string, includeAnswers: boolean) => void;
  onCancel: () => void;
}

export function ExportQuestionBankPdfDialog({ bankName, questions, loading, onConfirm, onCancel }: Props) {
  const { t } = useTranslation("knowledge");

  const allIds = questions.map((q) => q.id);
  const [selected, setSelected] = useState<Set<number>>(new Set(allIds));
  const [title, setTitle] = useState(bankName);
  const [includeAnswers, setIncludeAnswers] = useState(true);

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });

  const allChecked = selected.size === allIds.length;
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(allIds));

  const typeLabel: Record<string, string> = {
    single: t("banks.typeLabels.single"),
    multiple: t("banks.typeLabels.multiple"),
    truefalse: t("banks.typeLabels.truefalse"),
  };

  return createPortal(
    <div
      className="fixed inset-0 z-300 flex items-center justify-center px-4"
      style={{ background: "rgba(5,6,8,0.4)", backdropFilter: "blur(8px)" }}
      onClick={onCancel}
    >
      <div
        className="relative w-full max-w-sm"
        style={{
          background: "var(--color-ink-200)",
          border: "1px solid var(--color-border-hi)",
          borderTop: "2px solid var(--color-primary-300)",
          animation: "var(--animate-scale-in)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center w-9 h-9 shrink-0"
              style={{
                background: "rgba(94,231,255,0.08)",
                border: "1px solid rgba(94,231,255,0.15)",
                color: "var(--color-primary-300)",
              }}
            >
              <Pdf size={16} />
            </div>
            <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
              {t("banks.pdfExportDialogTitle")}
            </p>
          </div>

          {/* PDF title input */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: "var(--color-txt-3)" }}>
              {t("banks.pdfExportTitleLabel")}
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm outline-none"
              style={{
                background: "var(--color-ink-400)",
                border: "1px solid var(--color-border-hi)",
                color: "var(--color-txt-1)",
              }}
            />
          </div>

          {/* Include answers toggle */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeAnswers}
              onChange={(e) => setIncludeAnswers(e.target.checked)}
              className="accent-primary-400"
            />
            <span className="text-xs font-semibold" style={{ color: "var(--color-txt-2)" }}>
              {t("banks.pdfExportIncludeAnswers")}
            </span>
          </label>

          {/* Select all toggle */}
          <label
            className="flex items-center gap-2 cursor-pointer select-none pb-1"
            style={{ borderBottom: "1px solid var(--color-border-hi)" }}
          >
            <input
              type="checkbox"
              checked={allChecked}
              onChange={toggleAll}
              className="accent-primary-400"
            />
            <span className="text-xs font-semibold" style={{ color: "var(--color-txt-2)" }}>
              {t("banks.pdfExportSelectAll")}
            </span>
          </label>

          {/* Question list */}
          <div className="flex flex-col gap-1 max-h-56 overflow-y-auto pr-1">
            {questions.map((q) => (
              <label
                key={q.id}
                className="flex items-start gap-2 cursor-pointer select-none px-2 py-1.5"
                style={{
                  background: selected.has(q.id) ? "rgba(94,231,255,0.05)" : "transparent",
                }}
              >
                <input
                  type="checkbox"
                  checked={selected.has(q.id)}
                  onChange={() => toggle(q.id)}
                  className="accent-primary-400 shrink-0 mt-0.5"
                />
                <span className="flex-1 min-w-0">
                  <span className="block text-xs truncate" style={{ color: "var(--color-txt-1)" }}>
                    {q.text}
                  </span>
                  <span className="text-xs" style={{ color: "var(--color-txt-4)" }}>
                    {typeLabel[q.type] ?? q.type} · {q.points} pt
                  </span>
                </span>
              </label>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: "var(--color-txt-3)" }}>
              {selected.size} / {allIds.length}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" icon={<X size={13} />} onClick={onCancel} disabled={loading}>
                {t("banks.cancel")}
              </Button>
              <Button
                size="sm"
                icon={<Download size={13} />}
                loading={loading}
                disabled={selected.size === 0 || !title.trim()}
                onClick={() => onConfirm([...selected], title.trim(), includeAnswers)}
              >
                {t("banks.pdfExportConfirm")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
