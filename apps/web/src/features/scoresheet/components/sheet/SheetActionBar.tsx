import { useNamespace } from '../../../../i18n/useNamespace';
import { Repeat, History, Pdf, Table, LockIcon } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Tooltip } from "../../../../shared/components/ui/Tooltip";

interface SheetActionBarProps {
  onExcelExport: () => void;
  onPdfExport: () => void;
  onTransfer: () => void;
  onHistory: () => void;
  onLockToggle: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
  isLocked: boolean;
}

export function SheetActionBar({ onExcelExport, onPdfExport, onTransfer, onHistory, onLockToggle, exportingExcel, exportingPdf, isLocked }: SheetActionBarProps) {
  const { t } = useNamespace('scoresheet');
  return (
    <div className="grid grid-cols-2 gap-2 w-full sm:flex sm:flex-row sm:flex-wrap sm:gap-2 sm:w-auto">
      <Button variant="secondary" onClick={onExcelExport} loading={exportingExcel} icon={<Table size={14} />} className="w-full sm:w-auto">
        {exportingExcel ? t("common.generating") : t("exportExcel")}
      </Button>
      <Button variant="secondary" onClick={onPdfExport} loading={exportingPdf} icon={<Pdf size={14} />} className="w-full sm:w-auto">
        {exportingPdf ? t("common.generating") : t("exportPdf")}
      </Button>
      <Tooltip text={t("transferTooltip")} position="bottom">
        <Button variant="secondary" onClick={onTransfer} icon={<Repeat size={14} />} className="w-full sm:w-auto disabled">
          {t("transferPoints")}
        </Button>
      </Tooltip>
      <Tooltip text={t("historyTooltip")} position="bottom">
        <Button variant="secondary" onClick={onHistory} icon={<History size={14} />} className="w-full sm:w-auto">
          {t("changeLog")}
        </Button>
      </Tooltip>
      <Button
        variant={isLocked ? "warning" : "secondary"}
        onClick={onLockToggle}
        icon={<LockIcon size={14} />}
        className="w-full sm:w-auto"
      >
        {isLocked ? t("unlock") : t("lock")}
      </Button>
    </div>
  );
}
