import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Download, FieldLabel, Pdf, Switch, X } from "@tapizlabs/ui";
import { CheckMark } from "../../../../../../shared/components/ui/CheckMark";
import type { QuestionDetailDto } from "../../../../models/QuestionBank";

interface Props {
  bankName: string;
  questions: QuestionDetailDto[];
  loading: boolean;
  onConfirm: (selectedIds: number[], title: string, includeAnswers: boolean) => void;
  onCancel: () => void;
}

const ROW = "flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left hover:bg-(--tapiz-bg-soft)";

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

  return (
    <BaseModal
      isOpen
      onClose={onCancel}
      size="lg"
      icon={<Pdf size={18} />}
      title={t("banks.pdfExportDialogTitle")}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onCancel} disabled={loading}>{t("banks.cancel")}</Button>
          <Button
            icon={<Download size={15} />}
            loading={loading}
            disabled={selected.size === 0 || !title.trim()}
            onClick={() => onConfirm([...selected], title.trim(), includeAnswers)}
          >
            {t("banks.pdfExportConfirm")}
          </Button>
        </>
      )}
    >
      <div className="space-y-4 text-left">
        <div>
          <FieldLabel htmlFor="pdf-title">{t("banks.pdfExportTitleLabel")}</FieldLabel>
          <input id="pdf-title" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field w-full" />
        </div>

        <Switch checked={includeAnswers} onChange={setIncludeAnswers} label={t("banks.pdfExportIncludeAnswers")} />

        <ul className="overflow-hidden rounded-xl border border-border">
          <li className="bg-(--tapiz-bg-surface-muted)">
            <button type="button" role="checkbox" aria-checked={allChecked} className={ROW} onClick={() => setSelected(allChecked ? new Set() : new Set(allIds))}>
              <CheckMark checked={allChecked} />
              <span className="flex-1 text-sm font-semibold text-txt-1">{t("banks.pdfExportSelectAll")}</span>
              <span className="text-xs tabular-nums text-txt-3">{selected.size} / {allIds.length}</span>
            </button>
          </li>
          {questions.map((q) => (
            <li key={q.id} className="border-t border-border">
              <button type="button" role="checkbox" aria-checked={selected.has(q.id)} className={ROW} onClick={() => toggle(q.id)}>
                <CheckMark checked={selected.has(q.id)} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-txt-1">{q.text}</span>
                  <span className="block text-xs text-txt-4">{t(`banks.typeLabels.${q.type}`)} · {q.points} {q.points === 1 ? t("banks.pointSingular") : t("banks.pointPlural")}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </BaseModal>
  );
}
