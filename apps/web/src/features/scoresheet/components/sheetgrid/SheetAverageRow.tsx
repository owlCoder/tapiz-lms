import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { Column } from "../../../../shared/models/Column";
import type { SheetRow } from "../../../../shared/models/SheetRow";
import { columnStats } from "./columnStats";

interface Props {
  rows: SheetRow[];
  visibleCols: Column[];
  deleteEnabled: boolean;
}

/** The class average, pinned under the grid; it follows the rows the search and filters leave. */
export function SheetAverageRow({ rows, visibleCols, deleteEnabled }: Props) {
  const { t } = useTranslation("scoresheet");
  const stats = useMemo(() => visibleCols.map((column) => ({ column, ...columnStats(column, rows) })), [rows, visibleCols]);

  if (rows.length === 0 || visibleCols.length === 0) return null;

  return (
    <tfoot>
      <tr>
        <td className="sheet-row-head" />
        <td className="scoresheet-frozen-student">{t("grid.average")}</td>
        <td className="scoresheet-frozen-index" />
        {stats.map(({ column, average, filled }) => (
          <td key={column.id}>
            {average == null ? null : (
              <>
                <strong>{average.toFixed(1).replace(/\.0$/, "")}</strong>
                <span>{filled}/{rows.length}</span>
              </>
            )}
          </td>
        ))}
        {deleteEnabled && <td />}
      </tr>
    </tfoot>
  );
}
