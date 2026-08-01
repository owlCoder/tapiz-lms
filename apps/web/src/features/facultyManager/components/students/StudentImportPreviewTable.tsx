// Presentational preview table for student roster import rows.
import { useMemo } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { DataTable } from "@tapizlabs/ui";
import type { Column } from "@tapizlabs/ui";
import type { StudentImportRowDto } from "@tapizlabs/sdk/admin";
import { TableEmptyState } from "../../../../shared/components/shared/TableEmptyState";

interface StudentImportPreviewTableProps {
  rows: StudentImportRowDto[];
}

export function StudentImportPreviewTable({ rows }: StudentImportPreviewTableProps) {
  const { t } = useNamespace("admin");

  const columns = useMemo<Column<StudentImportRowDto>[]>(
    () => [
      {
        id: "rowIndex",
        // 1-based: the header occupies line 1 of the file the user is looking at.
        header: t("fm.students.import.table.row"),
        align: "right",
        cell: (row) => row.rowIndex + 2,
        sortable: true,
        sortAccessor: (row) => row.rowIndex,
      },
      {
        id: "name",
        header: t("fm.students.import.table.name"),
        cell: (row) => `${row.firstName} ${row.lastName}`.trim() || "-",
        sortable: true,
        sortAccessor: (row) => `${row.lastName} ${row.firstName}`,
      },
      {
        id: "email",
        header: t("fm.students.import.table.email"),
        cell: (row) => <span className="font-mono text-2xs">{row.email || "-"}</span>,
        sortable: true,
        sortAccessor: (row) => row.email,
      },
      {
        id: "index",
        header: t("fm.students.import.table.index"),
        cell: (row) =>
          row.smer || row.indexNumber ? (
            <span className="font-mono text-2xs">
              {row.smer} {row.indexNumber}/{row.enrollmentYear}
            </span>
          ) : (
            "-"
          ),
      },
      {
        id: "status",
        header: t("fm.students.import.table.status"),
        cell: (row) => {
          if (row.status === "create") {
            return <span className="text-good">{t("fm.students.import.status.create")}</span>;
          }
          const tone = row.status === "conflict" ? "text-txt-3" : "text-warn";
          return (
            <span className={tone}>
              {row.code ? t(`fm.students.import.codes.${row.code}`, row.codeParams) : t("fm.students.import.status.error")}
            </span>
          );
        },
      },
    ],
    [t],
  );

  return (
    <DataTable
      data={rows}
      columns={columns}
      rowKey={(row) => String(row.rowIndex)}
      emptyState={<TableEmptyState surface={false} size="compact" glyph="people" message={t("fm.students.import.table.empty")} />}
    />
  );
}
