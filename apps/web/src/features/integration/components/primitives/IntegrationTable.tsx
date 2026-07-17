import type { ReactNode } from "react";

type Row = { cells: ReactNode[]; highlight?: boolean };

/**
 * Modern comparison table used across the integration deck. On wide screens it
 * renders as a rounded, zebra-striped table; below 720px it collapses each row
 * into a stacked card where every cell is prefixed by its column label
 * (`data-label`, derived from `headers` when they are plain strings).
 */
export function IntegrationTable({ headers, rows }: { headers: ReactNode[]; rows: Row[] }) {
  const labels = headers.map((h) => (typeof h === "string" ? h : ""));

  return (
    <div className="lp-integration-table-wrap">
      <table className="lp-integration-table">
        <thead>
          <tr>
            {headers.map((header, index) => (
              <th key={index}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className={row.highlight ? "is-highlighted" : ""}>
              {row.cells.map((cell, cellIndex) => (
                <td key={cellIndex} data-label={labels[cellIndex] || undefined}>
                  <span className="lp-integration-td-value">{cell}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
