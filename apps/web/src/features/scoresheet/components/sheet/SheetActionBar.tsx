import { useNamespace } from '../../../../i18n/useNamespace';
import { ExportDropdown } from "./ExportDropdown";

interface SheetActionBarProps {
  onExcelExport: () => void;
  onPdfExport: () => void;
  onBulkImport: () => void;
  onCopyColumns: () => void;
  onTransfer: () => void;
  onHistory: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
  bulkImportDisabled: boolean;
  copyColumnsDisabled: boolean;
  deleteEnabled: boolean;
  onToggleDeleteEnabled: () => void;
}

export function SheetActionBar({
  onExcelExport, onPdfExport, onBulkImport, onCopyColumns, onTransfer, onHistory,
  exportingExcel, exportingPdf, bulkImportDisabled, copyColumnsDisabled,
  deleteEnabled, onToggleDeleteEnabled,
}: SheetActionBarProps) {
  useNamespace('scoresheet');
  return (
    <div className="w-full sm:w-auto">
      <ExportDropdown
        onExcelExport={onExcelExport}
        onPdfExport={onPdfExport}
        onBulkImport={onBulkImport}
        onCopyColumns={onCopyColumns}
        onTransfer={onTransfer}
        onHistory={onHistory}
        exportingExcel={exportingExcel}
        exportingPdf={exportingPdf}
        bulkImportDisabled={bulkImportDisabled}
        copyColumnsDisabled={copyColumnsDisabled}
        deleteEnabled={deleteEnabled}
        onToggleDeleteEnabled={onToggleDeleteEnabled}
      />
    </div>
  );
}

