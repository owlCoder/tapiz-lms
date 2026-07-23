import { useNamespace } from '../../../../i18n/useNamespace';
import { ExportDropdown } from "./ExportDropdown";

interface SheetActionBarProps {
  onExcelExport: () => void;
  onPdfExport: () => void;
  onBulkImport: () => void;
  onImportStudents: () => void;
  onCopyColumns: () => void;
  onTransfer: () => void;
  onHistory: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
  bulkImportDisabled: boolean;
  importStudentsDisabled: boolean;
  copyColumnsDisabled: boolean;
  deleteEnabled: boolean;
  onToggleDeleteEnabled: () => void;
}

export function SheetActionBar({
  onExcelExport, onPdfExport, onBulkImport, onImportStudents, onCopyColumns, onTransfer, onHistory,
  exportingExcel, exportingPdf, bulkImportDisabled, importStudentsDisabled, copyColumnsDisabled,
  deleteEnabled, onToggleDeleteEnabled,
}: SheetActionBarProps) {
  useNamespace('scoresheet');
  return (
    <ExportDropdown
      onExcelExport={onExcelExport}
      onPdfExport={onPdfExport}
      onBulkImport={onBulkImport}
      onImportStudents={onImportStudents}
      onCopyColumns={onCopyColumns}
      onTransfer={onTransfer}
      onHistory={onHistory}
      exportingExcel={exportingExcel}
      exportingPdf={exportingPdf}
      bulkImportDisabled={bulkImportDisabled}
      importStudentsDisabled={importStudentsDisabled}
      copyColumnsDisabled={copyColumnsDisabled}
      deleteEnabled={deleteEnabled}
      onToggleDeleteEnabled={onToggleDeleteEnabled}
    />
  );
}

