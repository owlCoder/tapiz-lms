import { ExportDropdown } from "./ExportDropdown";

export interface SheetActionBarProps {
  onExcelExport: () => void;
  onPdfExport: () => void;
  onBulkImport: () => void;
  onImportStudents: () => void;
  onCopyColumns: () => void;
  onTransfer: () => void;
  onHistory: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
  excelAvailable: boolean;
  pdfAvailable: boolean;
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
  excelAvailable,
  pdfAvailable,
}: SheetActionBarProps) {
  return (
    <ExportDropdown
      onExcelExport={onExcelExport}
      onPdfExport={onPdfExport}
      exportingExcel={exportingExcel}
      exportingPdf={exportingPdf}
      excelAvailable={excelAvailable}
      pdfAvailable={pdfAvailable}
    />
  );
}
