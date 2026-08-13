import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { ActionMenu } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { QuestionBankSummaryDto } from "../../../../models/QuestionBank";
import { CARD_EDGE_GLYPH_CLASSNAME, CONTENT_CARD_CLASSNAME, CONTENT_CARD_SHELL_CLASSNAME } from "../../../../../../shared/components/ui/listRowStyles";

interface Props {
  bank: QuestionBankSummaryDto;
  index: number;
  isRenaming: boolean;
  renameValue: string;
  renaming: boolean;
  exporting: boolean;
  loadingPdf: boolean;
  onOpen: (bankId: number) => void;
  onOpenWithNewQuestion: (bankId: number) => void;
  onOpenTags: (bank: QuestionBankSummaryDto) => void;
  onRenameStart: (bank: QuestionBankSummaryDto) => void;
  onRenameValueChange: (nextValue: string) => void;
  onRenameSubmit: (bankId: number) => void;
  onRenameCancel: () => void;
  onExport: (bankId: number, bankName: string) => void;
  onPdfExport: (bankId: number, bankName: string) => void;
  onDelete: (bankId: number) => void;
  onUnlink: (bankId: number) => void;
  onPublishFlashcards: (bank: QuestionBankSummaryDto) => void;
}

export function QuestionBankRow({
  bank,
  index,
  isRenaming,
  renameValue,
  renaming,
  exporting,
  loadingPdf,
  onOpen,
  onOpenWithNewQuestion,
  onOpenTags,
  onRenameStart,
  onRenameValueChange,
  onRenameSubmit,
  onRenameCancel,
  onExport,
  onPdfExport,
  onDelete,
  onUnlink,
  onPublishFlashcards,
}: Props) {
  const { t } = useTranslation("knowledge");

  if (isRenaming) {
    return (
      <div className={`${CONTENT_CARD_SHELL_CLASSNAME} p-5`}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8">
            <span className="text-xs font-semibold text-primary-300">
              B{String(index).padStart(2, "0")}
            </span>
          </div>
          <form
            className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center"
            onSubmit={(event) => {
              event.preventDefault();
              if (renameValue.trim()) onRenameSubmit(bank.id);
            }}
          >
            <input
              autoFocus
              value={renameValue}
              onChange={(event) => onRenameValueChange(event.target.value)}
              className="rounded-sm h-8 min-w-0 flex-1 border border-border bg-ink-200 px-2 text-sm text-txt-1 outline-none focus:border-primary-300"
              onKeyDown={(event) => {
                if (event.key === "Escape") onRenameCancel();
              }}
            />
            <Button size="sm" type="submit" icon={<Icon.Check size={12} />} disabled={!renameValue.trim()} loading={renaming} />
            <Button size="sm" variant="secondary" type="button" icon={<Icon.X size={12} />} onClick={onRenameCancel} />
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={CONTENT_CARD_CLASSNAME}>
      <Icon.Layers aria-hidden="true" className={CARD_EDGE_GLYPH_CLASSNAME} />
      <div className="relative flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8">
          <span className="text-xs font-semibold text-primary-300">
            B{String(index).padStart(2, "0")}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <button className="min-w-0 text-left" onClick={() => onOpen(bank.id)}>
            <span className="block truncate text-base font-semibold text-txt-1 group-hover:text-primary-300">{bank.name}</span>
          </button>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-2xs text-txt-3">
              {t("banks.questions_other", { count: bank.questionCount })}
            </span>
            <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-2xs text-txt-3">
              {bank.questionCount === 0 ? t("banks.noQuestionsEmpty") : t("banks.viewQuestions")}
            </span>
            {bank.isLinked && (
              <span className="flex items-center gap-1 rounded-full border border-primary-300/20 bg-primary-300/8 px-2 py-0.5 text-2xs text-primary-300">
                <Icon.Link2 size={10} />
                {t("banks.link.linkedBadge")}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:shrink-0 lg:self-center">
          <Button size="sm" className="whitespace-nowrap" onClick={() => onOpenWithNewQuestion(bank.id)} icon={<Icon.Plus size={13} />}>
            {t("banks.newQuestion")}
          </Button>
          <Button size="sm" variant="secondary" className="whitespace-nowrap" onClick={() => onOpen(bank.id)} icon={<Icon.Eye size={13} />}>
            {t("banks.viewQuestions")}
          </Button>
          <ActionMenu
            label={t("banks.actions")}
            icon={<Icon.Gear size={12} />}
            fullWidth
            buttonClassName="w-full whitespace-nowrap sm:w-auto"
            items={[
              {
                key: "tags",
                label: t("banks.tags.panelTitle"),
                icon: <Icon.Book size={14} />,
                onSelect: () => onOpenTags(bank),
              },
              {
                key: "publish-flashcards",
                label: t("banks.publishFlashcards"),
                icon: <Icon.Layers size={14} />,
                // A bank with no questions has nothing to turn into cards.
                disabled: bank.questionCount === 0,
                onSelect: () => onPublishFlashcards(bank),
              },
              {
                key: "rename",
                label: t("banks.rename"),
                icon: <Icon.Edit size={14} />,
                onSelect: () => onRenameStart(bank),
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
              bank.isLinked
                ? {
                    key: "unlink",
                    label: t("banks.link.unlinkFromSubject"),
                    icon: <Icon.X size={14} />,
                    danger: true,
                    onSelect: () => onUnlink(bank.id),
                  }
                : {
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
    </div>
  );
}
