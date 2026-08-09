import { useNamespace } from "../../../../i18n/useNamespace";
import {
  ActionMenu,
  Download,
  Pdf,
  Table,
} from "@tapizlabs/ui";

interface ExportDropdownProps {
  onExcelExport: () => void;
  onPdfExport: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
  excelAvailable: boolean;
  pdfAvailable: boolean;
}

export function ExportDropdown({
  onExcelExport,
  onPdfExport,
  exportingExcel,
  exportingPdf,
  excelAvailable,
  pdfAvailable,
}: ExportDropdownProps) {
  const { t } = useNamespace("scoresheet");
  const busy = exportingExcel || exportingPdf;

  return (
    <ActionMenu
      label={busy ? t("common.generating") : t("exportDropdown")}
      icon={<Download size={14} />}
      buttonSize="sm"
      buttonVariant="secondary"
      buttonClassName="whitespace-nowrap"
      items={[
        {
          key: "excel",
          label: excelAvailable ? t("exportExcel") : t("workspace.unavailableAction", { action: t("exportExcel") }),
          icon: <Table size={14} className="text-primary-300" />,
          onSelect: onExcelExport,
          disabled: busy || !excelAvailable,
          loading: exportingExcel,
        },
        {
          key: "pdf",
          label: pdfAvailable ? t("exportPdf") : t("workspace.unavailableAction", { action: t("exportPdf") }),
          icon: <Pdf size={14} className="text-primary-300" />,
          onSelect: onPdfExport,
          disabled: busy || !pdfAvailable,
          loading: exportingPdf,
        },
      ]}
    />
  );
}
