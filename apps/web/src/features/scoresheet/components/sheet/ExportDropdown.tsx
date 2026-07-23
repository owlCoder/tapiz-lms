import { useNamespace } from "../../../../i18n/useNamespace";
import { ActionMenu, Table, SlidersHorizontal, Pdf, FileUpload, UserPlus, Copy, Repeat, History, Trash, Shield } from "@tapizlabs/ui";

interface ExportDropdownProps {
  onExcelExport: () => void;
  onPdfExport: () => void;
  onBulkImport: () => void;
  onImportStudents: () => void;
  onCopyColumns: () => void;
  onTransfer: () => void;
  onHistory: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
  bulkImportDisabled: boolean;
  importStudentsDisabled: boolean;
  copyColumnsDisabled: boolean;
  deleteEnabled: boolean;
  onToggleDeleteEnabled: () => void;
}

export function ExportDropdown({
  onExcelExport, onPdfExport, onBulkImport, onImportStudents, onCopyColumns, onTransfer, onHistory,
  exportingExcel, exportingPdf, bulkImportDisabled, importStudentsDisabled, copyColumnsDisabled,
  deleteEnabled, onToggleDeleteEnabled,
}: ExportDropdownProps) {
  const { t } = useNamespace("scoresheet");
  const busy = exportingExcel || exportingPdf;

  return (
    <ActionMenu
      label={busy ? t("common.generating") : t("advanced")}
      icon={<SlidersHorizontal size={14} />}
      buttonSize="sm"
      buttonVariant="outline-primary"
      buttonIconOnly
      items={[
        { key: "excel", label: t("exportExcel"), icon: <Table size={14} className="text-primary-300" />, onSelect: onExcelExport, disabled: busy, loading: exportingExcel },
        { key: "pdf", label: t("exportPdf"), icon: <Pdf size={14} className="text-primary-300" />, onSelect: onPdfExport, disabled: busy, loading: exportingPdf },
        { key: "bulkImport", label: t("bulkImport.openButton"), icon: <FileUpload size={14} className="text-primary-300" />, onSelect: onBulkImport, disabled: busy || bulkImportDisabled },
        { key: "importStudents", label: t("toolbar.importStudents"), icon: <UserPlus size={14} className="text-primary-300" />, onSelect: onImportStudents, disabled: busy || importStudentsDisabled },
        { key: "copyColumns", label: t("toolbar.copyColumns"), icon: <Copy size={14} className="text-primary-300" />, onSelect: onCopyColumns, disabled: busy || copyColumnsDisabled },
        { key: "transfer", label: t("transferPoints"), icon: <Repeat size={14} className="text-primary-300" />, onSelect: onTransfer, disabled: busy },
        { key: "history", label: t("changeLog"), icon: <History size={14} className="text-primary-300" />, onSelect: onHistory, disabled: busy },
        {
          key: "toggleDelete",
          label: deleteEnabled ? t("advancedMenu.disableDeletion") : t("advancedMenu.enableDeletion"),
          icon: deleteEnabled ? <Shield size={14} className="text-warn" /> : <Trash size={14} className="text-primary-300" />,
          onSelect: onToggleDeleteEnabled,
          disabled: busy,
          danger: deleteEnabled,
        },
      ]}
    />
  );
}
