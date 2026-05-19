import { useNamespace } from '../../../../i18n/useNamespace';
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

export function SheetActionBar({ onExcelExport, onPdfExport, onTransfer, onHistory, exportingExcel, exportingPdf }: SheetActionBarProps) {
  const { t } = useNamespace('scoresheet');
  return (
    <div className="grid grid-cols-2 gap-2 w-full sm:flex sm:flex-row sm:flex-wrap sm:gap-2 sm:w-auto">
      <Button variant="secondary" onClick={onExcelExport} loading={exportingExcel} icon={<Table size={14} />} className="w-full sm:w-auto">
        {exportingExcel ? t("common.generating") : t("scoresheet.exportExcel")}
      </Button>
      <Button variant="secondary" onClick={onPdfExport} loading={exportingPdf} icon={<Pdf size={14} />} className="w-full sm:w-auto">
        {exportingPdf ? t("common.generating") : t("scoresheet.exportPdf")}
      </Button>
      <Tooltip text={t("scoresheet.transferTooltip")} position="bottom">
        <Button variant="secondary" onClick={onTransfer} icon={<Repeat size={14} />} className="w-full sm:w-auto disabled">
          {t("scoresheet.transferPoints")}
        </Button>
      </Tooltip>
      <Tooltip text={t("scoresheet.historyTooltip")} position="bottom">
        <Button variant="secondary" onClick={onHistory} icon={<History size={14} />} className="w-full sm:w-auto">
          {t("scoresheet.changeLog")}
        </Button>
      </Tooltip>
    </div>
  );
}
