// Presentational preview table for bulk grade import rows (ok vs error styled distinctly).
import { useMemo } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { Check, Alert } from "../../../shared/components/icons";
import { DataTable } from "../../../shared/components/ui/table";
import type { Column } from "../../../shared/components/ui/table";
import type { BulkGradeImportPreviewRow } from "../models/bulkGradeImport.types";

interface BulkGradeImportPreviewTableProps {
  rows: BulkGradeImportPreviewRow[];
}

export function BulkGradeImportPreviewTable({ rows }: BulkGradeImportPreviewTableProps) {
  const { t } = useNamespace("scoresheet");

  const columns = useMemo<Column<BulkGradeImportPreviewRow>[]>(
    () => [
      {
        id: "status",
        header: t("bulkImport.table.status"),
        align: "center",
        cell: (row) =>
          row.status === "ok" ? (
            <span className="inline-flex items-center justify-center text-[var(--color-good)]" title={t("bulkImport.status.ok")}>
              <Check size={14} />
            </span>
          ) : (
            <span className="inline-flex items-center justify-center text-[var(--color-warn)]" title={t("bulkImport.status.error")}>
              <Alert size={14} />
            </span>
          ),
      },
      {
        id: "rowIndex",
        header: t("bulkImport.table.row"),
        align: "right",
        cell: (row) => row.rowIndex,
        sortable: true,
        sortAccessor: (row) => row.rowIndex,
      },
      {
        id: "studentIdentifier",
        header: t("bulkImport.table.indexNumber"),
        cell: (row) => <span className="font-mono">{row.studentIdentifier}</span>,
        sortable: true,
        sortAccessor: (row) => row.studentIdentifier,
      },
      {
        id: "value",
        header: t("bulkImport.table.value"),
        cell: (row) => row.value,
      },
      {
        id: "error",
        header: t("bulkImport.table.error"),
        cell: (row) =>
          row.error ? <span className="text-[var(--color-warn)]">{row.error}</span> : "—",
      },
    ],
    [t],
  );

  return (
    <DataTable
      data={rows}
      columns={columns}
      rowKey={(row) => String(row.rowIndex)}
      emptyState={t("bulkImport.table.empty")}
    />
  );
}
