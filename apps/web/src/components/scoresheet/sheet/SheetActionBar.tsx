import { Download, Repeat, History } from "../../icons";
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
    <div className="grid grid-cols-2 gap-2 sm:flex w-full sm:flex-row sm:flex-wrap sm:gap-2">
      <Button 
        variant="secondary" 
        onClick={onExcelExport} 
        loading={exportingExcel} 
        icon={<Download size={14} />} 
        className="w-full sm:w-auto"
      >
        {exportingExcel ? "Generisanje..." : "Izvoz u Excel"}
      </Button>
      <Button 
        variant="secondary" 
        onClick={onPdfExport} 
        loading={exportingPdf} 
        icon={<Download size={14} />} 
        className="w-full sm:w-auto"
      >
        {exportingPdf ? "Generisanje..." : "Izvoz u PDF"}
      </Button>
      <Button 
        variant="secondary" 
        onClick={onTransfer} 
        icon={<Repeat size={14} />} 
        className="w-full sm:w-auto"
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