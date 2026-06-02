import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../../../../shared/components/ui/forms/Button";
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
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onOutside(event: MouseEvent) {
      if (actionsRef.current && !actionsRef.current.contains(event.target as Node)) {
        setActionsOpen(false);
      }
    }

    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const menuStyle: React.CSSProperties = {
    background: "var(--color-ink-200)",
    border: "1px solid var(--color-border-hi)",
    borderTop: "2px solid var(--color-primary-300)",
    boxShadow: "0 16px 48px -8px rgba(0,0,0,0.45)",
    maxHeight: "min(320px, calc(100vh - 180px))",
  };

  const itemBase =
    "w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left transition-colors duration-100 disabled:opacity-40 disabled:cursor-not-allowed border-l-2 border-transparent hover:border-[var(--color-primary-300)] hover:text-[var(--color-txt-1)]";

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

      <div ref={actionsRef} className="relative mt-auto w-full shrink-0">
        <Button
          size="sm"
          variant="secondary"
          icon={<Icon.Gear size={12} />}
          iconRight={<Icon.ChevronDown size={11} />}
          onClick={() => setActionsOpen((open) => !open)}
          className="w-full"
        >
          {t("banks.actions")}
        </Button>

        {actionsOpen && (
          <>
            <button
              type="button"
              className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[3px]"
              aria-label={t("banks.actions")}
              onClick={() => setActionsOpen(false)}
            />
            <div
              className="absolute bottom-full left-0 right-0 z-50 mb-1 overflow-auto"
              style={menuStyle}
            >
              <button
                className={itemBase}
                style={{ color: "var(--color-txt-2)" }}
                onClick={() => {
                  setActionsOpen(false);
                  onOpen(bank.id);
                }}
              >
                <Icon.Eye size={14} className="shrink-0 text-primary-300" />
                {t("banks.viewQuestions")}
              </button>
              <button
                className={itemBase}
                style={{ color: "var(--color-txt-2)" }}
                onClick={() => {
                  setActionsOpen(false);
                  onOpenWithNewQuestion(bank.id);
                }}
              >
                <Icon.Plus size={14} className="shrink-0 text-primary-300" />
                {t("banks.newQuestion")}
              </button>
              <button
                className={itemBase}
                style={{ color: "var(--color-txt-2)" }}
                disabled={exporting}
                onClick={() => {
                  setActionsOpen(false);
                  onExport(bank.id, bank.name);
                }}
              >
                <Icon.Download size={14} className="shrink-0 text-primary-300" />
                {t("banks.export")}
              </button>
              <button
                className={itemBase}
                style={{ color: "var(--color-txt-2)" }}
                disabled={loadingPdf}
                onClick={() => {
                  setActionsOpen(false);
                  onPdfExport(bank.id, bank.name);
                }}
              >
                <Icon.Pdf size={14} className="shrink-0 text-primary-300" />
                {t("banks.pdfExport")}
              </button>
              <div style={{ borderTop: "1px solid var(--color-border)" }} />
              <button
                className={itemBase}
                style={{ color: "var(--color-warn)" }}
                onClick={() => {
                  setActionsOpen(false);
                  onDelete(bank.id);
                }}
              >
                <Icon.Trash size={14} className="shrink-0 text-warn" />
                {t("banks.deleteBank")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
