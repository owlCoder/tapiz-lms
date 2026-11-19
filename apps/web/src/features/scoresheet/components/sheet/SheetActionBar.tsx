import { ExportDropdown } from "./ExportDropdown";

export interface SheetExportControls {
  onExcelExport: () => void;
  onPdfExport: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
}

export interface SheetWorkspaceActions extends SheetExportControls {
  onBulkImport: () => void;
  onImportStudents: () => void;
  onCopyColumns: () => void;
  onTransfer: () => void;
  onHistory: () => void;
  bulkImportDisabled: boolean;
  importStudentsDisabled: boolean;
  copyColumnsDisabled: boolean;
  deleteEnabled: boolean;
  onToggleDeleteEnabled: () => void;
}

export function SheetActionBar({
  onExcelExport,
  onPdfExport,
  exportingExcel,
  exportingPdf,
}: SheetExportControls) {
  return (
    <ExportDropdown
      onExcelExport={onExcelExport}
      onPdfExport={onPdfExport}
      exportingExcel={exportingExcel}
      exportingPdf={exportingPdf}
    />
  );
}
