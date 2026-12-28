// Renders all scoresheet-level modals from a single place to keep the page clean.
import { ReactNode } from "react";
import { Column } from "../../../../shared/models/Column";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { SheetSummary } from "../../../../shared/models/SheetSummary";
import { AddColumnModal } from "../columns/modals/AddColumnModal";
import { EditColumnModal } from "../columns/modals/EditColumnModal";
import { ConfirmDialog } from "@tapizlabs/ui";
import { NewSheetModal } from "../modals/NewSheetModal";
import { TransferWizard } from "../modals/TransferWizard";
import { ExportColumnsDialog } from "../modals/ExportColumnsDialog";

type ColumnUpdates = {
  name: string;
  type: string;
  maxPoints: number | null;
  passThreshold: number | null;
  formula: string | null;
  studentVisible: boolean;
  releaseAt: string | null;
};

interface SheetModalsRendererProps {
  subjectId: number;
  showNewSheet: boolean;
  onCloseNewSheet: () => void;
  onCreateSheet: (name: string, year: string) => void;
  showAddCol: boolean;
  onCloseAddCol: () => void;
  onAddColumn: (name: string, type: string, maxPoints: number | null, passThreshold: number | null, formula: string | null) => void;
  editingCol: Column | null;
  onCloseEditCol: () => void;
  onSaveEditCol: (colId: number, updates: ColumnUpdates) => void;
  showTransfer: boolean;
  onCloseTransfer: () => void;
  onTransferDone: () => void;
  confirm: { title: string; description: ReactNode; onConfirm: () => void, icon?: ReactNode, danger?: boolean } | null;
  onConfirmCancel: () => void;
  confirmLabel: string;
  cancelLabel: string;
  sheet: SheetFull | null;
  sheets: SheetSummary[];
  showExportDialog: boolean;
  exportingPdf: boolean;
  onExportConfirm: (selectedIds: string[], title?: string, printFriendly?: boolean) => void;
  onExportCancel: () => void;
}

export function SheetModalsRenderer({
  showNewSheet,
  onCloseNewSheet,
  onCreateSheet,
  showAddCol,
  onCloseAddCol,
  onAddColumn,
  editingCol,
  onCloseEditCol,
  onSaveEditCol,
  showTransfer,
  onCloseTransfer,
  onTransferDone,
  confirm,
  onConfirmCancel,
  confirmLabel,
  cancelLabel,
  sheet,
  sheets,
  showExportDialog,
  exportingPdf,
  onExportConfirm,
  onExportCancel,
  subjectId,
}: SheetModalsRendererProps) {
  return (
    <>
      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          description={confirm.description}
          confirmLabel={confirmLabel}
          cancelLabel={cancelLabel}
          onConfirm={confirm.onConfirm}
          onCancel={onConfirmCancel}
          icon={confirm.icon}
          danger={confirm.danger}
        />
      )}
      <NewSheetModal isOpen={showNewSheet} onClose={onCloseNewSheet} onCreate={onCreateSheet} />
      {sheet && (
        <AddColumnModal isOpen={showAddCol} sheetColumns={sheet.columns} onClose={onCloseAddCol} onAdd={onAddColumn} />
      )}
      {sheet && (
        <EditColumnModal
          col={editingCol}
          sheetColumns={sheet.columns}
          onClose={onCloseEditCol}
          onSave={onSaveEditCol}
        />
      )}
      {sheet && (
        <TransferWizard
          isOpen={showTransfer}
          sheet={sheet}
          subjectId={subjectId}
          allSheets={sheets}
          onClose={onCloseTransfer}
          onDone={onTransferDone}
        />
      )}
      {sheet && (
        <ExportColumnsDialog
          isOpen={showExportDialog}
          columns={sheet.columns}
          defaultTitle={sheet.name}
          loading={exportingPdf}
          onConfirm={onExportConfirm}
          onCancel={onExportCancel}
        />
      )}
    </>
  );
}

