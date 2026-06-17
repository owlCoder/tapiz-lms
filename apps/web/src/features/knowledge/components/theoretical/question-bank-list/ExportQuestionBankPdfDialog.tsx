import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { Pdf, X, Download } from "@tapizlabs/ui";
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

  return (
    <SidePanel
      isOpen
      onClose={onCancel}
      title={t("banks.pdfExportDialogTitle")}
      icon={<Pdf size={18} className="text-primary-300" />}
      closeLabel={t("banks.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            fullWidth
            icon={<Download size={14} />}
            loading={loading}
            disabled={selected.size === 0 || !title.trim()}
            onClick={() => onConfirm([...selected], title.trim(), includeAnswers)}
          >
            {t("banks.pdfExportConfirm")}
          </Button>
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onCancel} disabled={loading}>
            {t("banks.cancel")}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* PDF title input */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3">
            {t("banks.pdfExportTitleLabel")}
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
          />
        </div>

        {/* Include answers toggle */}
        <label className="flex cursor-pointer select-none items-center gap-2">
          <input
            type="checkbox"
            checked={includeAnswers}
            onChange={(e) => setIncludeAnswers(e.target.checked)}
            className="accent-primary-400"
          />
          <span className="text-xs font-semibold text-txt-2">
            {t("banks.pdfExportIncludeAnswers")}
          </span>
        </label>

        {/* Select all toggle + count */}
        <label className="flex cursor-pointer select-none items-center justify-between gap-2 border-b border-border-hi pb-1">
          <span className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={allChecked}
              onChange={toggleAll}
              className="accent-primary-400"
            />
            <span className="text-xs font-semibold text-txt-2">
              {t("banks.pdfExportSelectAll")}
            </span>
          </span>
          <span className="text-xs text-txt-3">{selected.size} / {allIds.length}</span>
        </label>

        {/* Question list */}
        <div className="flex flex-col gap-1">
          {questions.map((q) => (
            <label
              key={q.id}
              className={`flex cursor-pointer select-none items-start gap-2 px-2 py-1.5 ${
                selected.has(q.id) ? "bg-primary-300/5" : ""
              }`}
            >
              <input
                type="checkbox"
                checked={selected.has(q.id)}
                onChange={() => toggle(q.id)}
                className="accent-primary-400 shrink-0 mt-0.5"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs text-txt-1">{q.text}</span>
                <span className="text-xs text-txt-4">
                  {typeLabel[q.type] ?? q.type} · {q.points} pt
                </span>
              </span>
            </label>
          ))}
        </div>
      </div>
    </SidePanel>
  );
}

