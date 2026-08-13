import { Pagination } from "../../../../../../shared/components/shared/Pagination";
import type { QuestionBankSummaryDto } from "../../../../models/QuestionBank";
import { QuestionBankRow } from "./QuestionBankRow";

interface Props {
  banks: QuestionBankSummaryDto[];
  page: number;
  totalPages: number;
  totalItems?: number;
  pageSize: number;
  renamingBankId: number | null;
  renameValue: string;
  renaming: boolean;
  exportingBankId: number | null;
  loadingPdfBankId: number | null;
  onPageChange: (page: number) => void;
  onOpen: (bankId: number) => void;
  onOpenWithNewQuestion: (bankId: number) => void;
  onOpenTags: (bank: QuestionBankSummaryDto) => void;
  onRenameStart: (bank: QuestionBankSummaryDto) => void;
  onRenameValueChange: (value: string) => void;
  onRenameSubmit: (bankId: number) => void;
  onRenameCancel: () => void;
  onExport: (bankId: number, bankName: string) => void;
  onPdfExport: (bankId: number, bankName: string) => void;
  onDelete: (bankId: number) => void;
  onUnlink: (bankId: number) => void;
  onPublishFlashcards: (bank: QuestionBankSummaryDto) => void;
}

export function QuestionBankRows({
  banks,
  page,
  totalPages,
  totalItems,
  pageSize,
  renamingBankId,
  renameValue,
  renaming,
  exportingBankId,
  loadingPdfBankId,
  onPageChange,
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
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {banks.map((bank, index) => (
          <QuestionBankRow
            key={bank.id}
            bank={bank}
            index={(page - 1) * pageSize + index + 1}
            isRenaming={renamingBankId === bank.id}
            renameValue={renameValue}
            renaming={renaming}
            exporting={exportingBankId === bank.id}
            loadingPdf={loadingPdfBankId === bank.id}
            onOpen={onOpen}
            onOpenWithNewQuestion={onOpenWithNewQuestion}
            onOpenTags={onOpenTags}
            onRenameStart={onRenameStart}
            onRenameValueChange={onRenameValueChange}
            onRenameSubmit={onRenameSubmit}
            onRenameCancel={onRenameCancel}
            onExport={onExport}
            onPdfExport={onPdfExport}
            onDelete={onDelete}
            onUnlink={onUnlink}
            onPublishFlashcards={onPublishFlashcards}
          />
        ))}
      </div>
      <Pagination page={page} totalPages={totalPages} onChange={onPageChange} totalItems={totalItems} pageSize={pageSize} />
    </div>
  );
}
