// Renders all scoresheet-level modals from a single place to keep the page clean.
import { ReactNode } from "react";
import { Column } from "../../../../shared/models/Column";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { SheetSummary } from "../../../../shared/models/SheetSummary";
import { AddColumnModal } from "../columns/modals/AddColumnModal";
import { EditColumnModal } from "../columns/modals/EditColumnModal";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import { NewSheetModal } from "../modals/NewSheetModal";
import { TransferWizard } from "../modals/TransferWizard";
import { ExportColumnsDialog } from "../modals/ExportColumnsDialog";

type ColumnUpdates = {
  name: string;
  type: string;
  maxPoints: number | null;
  formula: string | null;
};

interface SheetModalsRendererProps {
  showNewSheet: boolean;
  onCloseNewSheet: () => void;
  onCreateSheet: (name: string, year: string) => void;
  showAddCol: boolean;
  onCloseAddCol: () => void;
  onAddColumn: (name: string, type: string, maxPoints: number | null, formula: string | null) => void;
  editingCol: Column | null;
  onCloseEditCol: () => void;
  onSaveEditCol: (colId: number, updates: ColumnUpdates) => void;
  showTransfer: boolean;
  onCloseTransfer: () => void;
  onTransferDone: () => void;
  confirm: { title: string; description: ReactNode; onConfirm: () => void, icon?: ReactNode, danger?: boolean } | null;
  onConfirmCancel: () => void;
  sheet: SheetFull | null;
  sheets: SheetSummary[];
  showExportDialog: boolean;
  exportingPdf: boolean;
  onExportConfirm: (selectedIds: string[]) => void;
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
  sheet,
  sheets,
  showExportDialog,
  exportingPdf,
  onExportConfirm,
  onExportCancel,
}: SheetModalsRendererProps) {
  return (
    <>
      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          description={confirm.description}
          onConfirm={confirm.onConfirm}
          onCancel={onConfirmCancel}
          icon={confirm.icon}
          danger={confirm.danger}
        />
      )}
      {showNewSheet && (
        <NewSheetModal onClose={onCloseNewSheet} onCreate={onCreateSheet} />
      )}
      {showAddCol && sheet && (
        <AddColumnModal sheetColumns={sheet.columns} onClose={onCloseAddCol} onAdd={onAddColumn} />
      )}
      {editingCol && sheet && (
        <EditColumnModal
          col={editingCol}
          sheetColumns={sheet.columns}
          onClose={onCloseEditCol}
          onSave={onSaveEditCol}
        />
      )}
      {showTransfer && sheet && (
        <TransferWizard
          sheet={sheet}
          allSheets={sheets}
          onClose={onCloseTransfer}
          onDone={onTransferDone}
        />
      )}
      {showExportDialog && sheet && (
        <ExportColumnsDialog
          columns={sheet.columns}
          loading={exportingPdf}
          onConfirm={onExportConfirm}
          onCancel={onExportCancel}
        />
      )}
    </>
  );
}
