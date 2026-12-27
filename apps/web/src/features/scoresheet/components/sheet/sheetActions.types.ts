export interface SheetWorkspaceActions {
  onExcelExport: () => void;
  onPdfExport: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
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
