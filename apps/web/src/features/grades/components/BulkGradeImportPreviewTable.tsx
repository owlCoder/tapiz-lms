// Presentational preview table for bulk grade import rows (error rows styled distinctly).
import { useMemo } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { DataTable, EmptyState, Table } from "@tapizlabs/ui";
import type { Column } from "@tapizlabs/ui";
import type { BulkGradeImportPreviewRow } from "../models/bulkGradeImport.types";

interface BulkGradeImportPreviewTableProps {
  rows: BulkGradeImportPreviewRow[];
}

export function BulkGradeImportPreviewTable({ rows }: BulkGradeImportPreviewTableProps) {
  const { t } = useNamespace("scoresheet");

  const columns = useMemo<Column<BulkGradeImportPreviewRow>[]>(
    () => [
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
          row.errorCode ? (
            <span className="text-warn">
              {t(`bulkImport.errorCodes.${row.errorCode}`, row.errorParams)}
            </span>
          ) : (
            "-"
          ),
      },
    ],
    [t],
  );

  return (
    <DataTable
      data={rows}
      columns={columns}
      rowKey={(row) => String(row.rowIndex)}
      emptyState={<EmptyState size="compact" surface={false} icon={<Table size={20} />} title={t("bulkImport.table.empty")} />}
    />
  );
}
