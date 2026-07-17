import type { ReactNode } from "react";

export function IntegrationTable({ headers, rows }: { headers: ReactNode[]; rows: { cells: ReactNode[]; highlight?: boolean }[] }) {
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
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
