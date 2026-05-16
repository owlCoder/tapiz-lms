// Toolbar above the sheet with subject selector and export/import actions.
import { Repeat, History, Pdf, Table } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Tooltip } from "../../../../shared/components/ui/Tooltip";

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
      <Tooltip text="Prenesi poene iz prethodne verzije tabele u trenutnu" position="bottom">
        <Button
          variant="secondary"
          onClick={onTransfer}
          icon={<Repeat size={14} />}
          className="w-full sm:w-auto disabled"
        >
          Prenos poena
        </Button>
      </Tooltip>
      <Tooltip text="Pregledaj sve prethodne verzije i izmene ove tabele" position="bottom">
        <Button
          variant="secondary"
          onClick={onHistory}
          icon={<History size={14} />}
          className="w-full sm:w-auto"
        >
          Spisak izmena
        </Button>
      </Tooltip>

    </div>
  );
}
