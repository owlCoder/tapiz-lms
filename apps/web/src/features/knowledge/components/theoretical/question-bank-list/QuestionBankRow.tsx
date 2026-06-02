import { useTranslation } from "react-i18next";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { ActionMenu } from "../../../../../shared/components/ui/actions/ActionMenu";
import * as Icon from "../../../../../shared/components/icons";
import type { QuestionBankSummaryDto } from "../../../models/QuestionBank";

interface Props {
  bank: QuestionBankSummaryDto;
  isRenaming: boolean;
  renameValue: string;
  renaming: boolean;
  exporting: boolean;
  loadingPdf: boolean;
  onOpen: (bankId: number) => void;
  onOpenWithNewQuestion: (bankId: number) => void;
  onRenameStart: (bank: QuestionBankSummaryDto) => void;
  onRenameValueChange: (nextValue: string) => void;
  onRenameSubmit: (bankId: number) => void;
  onRenameCancel: () => void;
  onExport: (bankId: number, bankName: string) => void;
  onPdfExport: (bankId: number, bankName: string) => void;
  onDelete: (bankId: number) => void;
}

export function QuestionBankRow({
  bank,
  isRenaming,
  renameValue,
  renaming,
  exporting,
  loadingPdf,
  onOpen,
  onOpenWithNewQuestion,
  onRenameStart,
  onRenameValueChange,
  onRenameSubmit,
  onRenameCancel,
  onExport,
  onPdfExport,
  onDelete,
}: Props) {
  const { t } = useTranslation("knowledge");

  if (isRenaming) {
    return (
      <div className="flex h-full flex-col gap-3 border border-border-hi border-t-2 border-t-primary-300 bg-ink-300 px-4 py-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.06)]">
          <Icon.Book size={15} className="text-primary-300" />
        </div>
        <form
          className="flex min-w-0 flex-1 flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (renameValue.trim()) onRenameSubmit(bank.id);
          }}
        >
          <input
            autoFocus
            value={renameValue}
            onChange={(event) => onRenameValueChange(event.target.value)}
            className="h-8 min-w-0 flex-1 border border-border-hi bg-ink-200 px-2 text-sm text-txt-1 outline-none"
            onKeyDown={(event) => {
              if (event.key === "Escape") onRenameCancel();
            }}
          />
          <Button size="sm" type="submit" icon={<Icon.Check size={12} />} disabled={!renameValue.trim()} loading={renaming}>
            <span className="hidden sm:inline">{t("banks.renameSave")}</span>
          </Button>
          <Button size="sm" variant="secondary" type="button" icon={<Icon.X size={12} />} onClick={onRenameCancel}>
            <span className="hidden sm:inline">{t("banks.cancel")}</span>
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3 border border-border-hi border-t-2 border-t-primary-300 bg-ink-300 px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.06)]">
          <Icon.Book size={15} className="text-primary-300" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <button className="min-w-0 text-left" onClick={() => onOpen(bank.id)}>
              <span className="block truncate text-sm font-semibold text-txt-1">{bank.name}</span>
            </button>
            <button
              className="shrink-0 p-0.5 opacity-60 transition-opacity hover:opacity-100"
              title={t("banks.rename")}
              onClick={() => onRenameStart(bank)}
            >
              <Icon.Edit size={11} className="text-txt-3" />
            </button>
          </div>
          <p className="mt-0.5 text-xs text-txt-4">{t("banks.questions_other", { count: bank.questionCount })}</p>
        </div>
      </div>

      <div className="mt-auto w-full shrink-0">
        <ActionMenu
          label={t("banks.actions")}
          icon={<Icon.Gear size={12} />}
          fullWidth
          buttonClassName="w-full"
          menuClassName="absolute bottom-full left-0 right-0 z-50 mb-1 overflow-auto"
          items={[
            {
              key: "view",
              label: t("banks.viewQuestions"),
              icon: <Icon.Eye size={14} />,
              onSelect: () => onOpen(bank.id),
            },
            {
              key: "new-question",
              label: t("banks.newQuestion"),
              icon: <Icon.Plus size={14} />,
              onSelect: () => onOpenWithNewQuestion(bank.id),
            },
            {
              key: "export",
              label: t("banks.export"),
              icon: <Icon.Download size={14} />,
              disabled: exporting,
              onSelect: () => onExport(bank.id, bank.name),
            },
            {
              key: "pdf",
              label: t("banks.pdfExport"),
              icon: <Icon.Pdf size={14} />,
              disabled: loadingPdf,
              onSelect: () => onPdfExport(bank.id, bank.name),
            },
            {
              key: "delete",
              label: t("banks.deleteBank"),
              icon: <Icon.Trash size={14} />,
              danger: true,
              onSelect: () => onDelete(bank.id),
            },
          ]}
        />
      </div>
    </div>
  );
}
