import { useState, useRef, useEffect } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Table, Pdf, FileUpload, Gear, Repeat, History, ChevronDown } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";

interface ExportDropdownProps {
  onExcelExport: () => void;
  onPdfExport: () => void;
  onBulkImport: () => void;
  onTransfer: () => void;
  onHistory: () => void;
  exportingExcel: boolean;
  exportingPdf: boolean;
  bulkImportDisabled: boolean;
}

const menuStyle: React.CSSProperties = {
  background: "var(--color-ink-200)",
  border: "1px solid var(--color-border-hi)",
  borderTop: "2px solid var(--color-primary-300)",
  boxShadow: "0 16px 48px -8px rgba(0,0,0,0.45)",
};

const itemBase = "w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left transition-colors duration-100 disabled:opacity-40 disabled:cursor-not-allowed border-l-2 border-transparent hover:border-[var(--color-primary-300)] hover:text-[var(--color-txt-1)]";

export function ExportDropdown({
  onExcelExport, onPdfExport, onBulkImport, onTransfer, onHistory,
  exportingExcel, exportingPdf, bulkImportDisabled,
}: ExportDropdownProps) {
  const { t } = useNamespace("scoresheet");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const busy = exportingExcel || exportingPdf;

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  return (
    <div ref={ref} className="relative w-full sm:w-auto">
      <Button
        variant="secondary"
        onClick={() => setOpen(o => !o)}
        loading={busy}
        icon={<Gear size={14} />}
        iconRight={<ChevronDown size={12} />}
        className="w-full sm:w-auto"
      >
        {busy ? t("common.generating") : t("advanced")}
      </Button>
      {open && !busy && (
        <div
          className="absolute left-0 top-full z-50 mt-1 w-[min(20rem,calc(100vw-2rem))] overflow-hidden sm:left-auto sm:right-0 sm:min-w-48 sm:w-auto"
          style={menuStyle}
        >
          <button
            className={itemBase}
            style={{ color: "var(--color-txt-2)" }}
            onClick={() => { setOpen(false); onExcelExport(); }}
          >
            <Table size={14} className="text-primary-300 shrink-0" />
            {t("exportExcel")}
          </button>
          <button
            className={itemBase}
            style={{ color: "var(--color-txt-2)" }}
            onClick={() => { setOpen(false); onPdfExport(); }}
          >
            <Pdf size={14} className="text-primary-300 shrink-0" />
            {t("exportPdf")}
          </button>
          <div style={{ borderTop: "1px solid var(--color-border)" }} />
          <button
            className={itemBase}
            style={{ color: bulkImportDisabled ? "var(--color-txt-4)" : "var(--color-txt-2)" }}
            disabled={bulkImportDisabled}
            onClick={() => { setOpen(false); onBulkImport(); }}
          >
            <FileUpload size={14} className="shrink-0" style={{ color: bulkImportDisabled ? "var(--color-txt-4)" : "var(--color-primary-300)" }} />
            {t("bulkImport.openButton")}
          </button>
          <div style={{ borderTop: "1px solid var(--color-border)" }} />
          <button
            className={itemBase}
            style={{ color: "var(--color-txt-2)" }}
            onClick={() => { setOpen(false); onTransfer(); }}
          >
            <Repeat size={14} className="text-primary-300 shrink-0" />
            {t("transferPoints")}
          </button>
          <button
            className={itemBase}
            style={{ color: "var(--color-txt-2)" }}
            onClick={() => { setOpen(false); onHistory(); }}
          >
            <History size={14} className="text-primary-300 shrink-0" />
            {t("changeLog")}
          </button>
        </div>
      )}
    </div>
  );
}

