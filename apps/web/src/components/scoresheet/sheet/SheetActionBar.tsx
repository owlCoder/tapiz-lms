import { Download, Repeat } from "../../icons";
import { Button } from "../../ui/forms/Button";

interface SheetActionBarProps {
  onExcelExport: () => void;
  onPdfExport: () => void;
  onTransfer: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
}

export function SheetActionBar({ onExcelExport, onPdfExport, onTransfer, exportingExcel, exportingPdf }: SheetActionBarProps) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Button variant="secondary" onClick={onExcelExport} loading={exportingExcel} icon={<Download size={14} />}>
        {exportingExcel ? "Generisanje..." : "Izvoz u Excel"}
      </Button>
      <Button variant="secondary" onClick={onPdfExport} loading={exportingPdf} icon={<Download size={14} />}>
        {exportingPdf ? "Generisanje..." : "Izvoz u PDF"}
      </Button>
      <Button variant="secondary" onClick={onTransfer} icon={<Repeat size={14} />}>Prenos poena</Button>
    </div>
  );
}