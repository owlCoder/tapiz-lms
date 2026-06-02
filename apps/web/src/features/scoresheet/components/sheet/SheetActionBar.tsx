import { useNamespace } from '../../../../i18n/useNamespace';
import { Repeat, History } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Tooltip } from "../../../../shared/components/ui/Tooltip";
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
  const { t } = useNamespace('scoresheet');
  return (
    <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
      <div className="w-full sm:w-auto">
        <ExportDropdown
          onExcelExport={onExcelExport}
          onPdfExport={onPdfExport}
          onBulkImport={onBulkImport}
          exportingExcel={exportingExcel}
          exportingPdf={exportingPdf}
          bulkImportDisabled={bulkImportDisabled}
        />
      </div>
      <div className="sm:hidden" />
      <div className="w-full sm:w-auto">
        <Tooltip text={t("transferTooltip")} position="bottom" wFull>
          <Button variant="secondary" onClick={onTransfer} icon={<Repeat size={14} />} className="w-full sm:w-auto">
            {t("transferPoints")}
          </Button>
        </Tooltip>
      </div>
      <div className="w-full sm:w-auto">
        <Tooltip text={t("historyTooltip")} position="bottom" wFull>
          <Button variant="secondary" onClick={onHistory} icon={<History size={14} />} className="w-full sm:w-auto">
            {t("changeLog")}
          </Button>
        </Tooltip>
      </div>
    </div>
  );
}
