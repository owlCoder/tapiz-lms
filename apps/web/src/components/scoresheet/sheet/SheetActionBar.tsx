// Toolbar above the sheet with subject selector and export/import actions.
import { Repeat, History, Pdf, Table } from "../../icons";
import { Button } from "../../ui/forms/Button";

interface SheetActionBarProps {
  onExcelExport: () => void;
  onPdfExport: () => void;
  onTransfer: () => void;
  onHistory: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
}

export function SheetActionBar({ 
  onExcelExport, 
  onPdfExport, 
  onTransfer, 
  onHistory, 
  exportingExcel, 
  exportingPdf 
}: SheetActionBarProps) {
  return (
    <div className="grid grid-cols-2 gap-2 w-full sm:flex sm:flex-row sm:flex-wrap sm:gap-2 sm:w-auto">
      <Button 
        variant="secondary" 
        onClick={onExcelExport} 
        loading={exportingExcel} 
        icon={<Table size={14} />} 
        className="w-full sm:w-auto"
      >
        {exportingExcel ? "Generisanje..." : "Izvoz u Excel"}
      </Button>
      <Button 
        variant="secondary" 
        onClick={onPdfExport} 
        loading={exportingPdf} 
        icon={<Pdf size={14} />} 
        className="w-full sm:w-auto"
      >
        {exportingPdf ? "Generisanje..." : "Izvoz u PDF"}
      </Button>
      {/* TODO IMPLEMENT!!! ROTATE IKONICA NA DUGMICIMA SKLONI */}
      <Button 
        variant="ghost" 
        onClick={onTransfer} 
        icon={<Repeat size={14} />} 
        className="w-full sm:w-auto disabled"
      >
        Prenos poena
      </Button>
      <Button 
        variant="secondary" 
        onClick={onHistory} 
        icon={<History size={14} />} 
        className="w-full sm:w-auto"
      >
        Istorija izmena
      </Button>
    </div>
  );
}
