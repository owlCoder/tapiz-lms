import { useNamespace } from '../../../../i18n/useNamespace';
import { ExportDropdown } from "./ExportDropdown";

interface SheetActionBarProps {
  onExcelExport: () => void;
  onPdfExport: () => void;
  onBulkImport: () => void;
  onTransfer: () => void;
  onHistory: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
  bulkImportDisabled: boolean;
}

export function SheetActionBar({ onExcelExport, onPdfExport, onBulkImport, onTransfer, onHistory, exportingExcel, exportingPdf, bulkImportDisabled }: SheetActionBarProps) {
  useNamespace('scoresheet');
  return (
    <div className="w-full sm:w-auto">
      <ExportDropdown
        onExcelExport={onExcelExport}
        onPdfExport={onPdfExport}
        onBulkImport={onBulkImport}
        onTransfer={onTransfer}
        onHistory={onHistory}
        exportingExcel={exportingExcel}
        exportingPdf={exportingPdf}
        bulkImportDisabled={bulkImportDisabled}
      />
    </div>
  );
}

