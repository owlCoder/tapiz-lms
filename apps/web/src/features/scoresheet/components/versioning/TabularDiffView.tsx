import { useState, useMemo } from "react";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { computeTableDiff } from "../../../../helpers/computeTableDiff";
import { useNamespace } from "../../../../i18n/useNamespace";

export function TabularDiffView({ older, newer, olderLabel, newerLabel }: {
    older: SheetFull;
    newer: SheetFull;
    olderLabel: string;
    newerLabel: string;
}) {
    const { t } = useNamespace("scoresheet");
    const [showOnlyChanged, setShowOnlyChanged] = useState(false);
    const { columns, rows } = useMemo(() => computeTableDiff(older, newer), [older, newer]);

    const filteredRows = showOnlyChanged
        ? rows.filter(r => r.status !== "unchanged")
        : rows;

    const changedCount = rows.filter(r => r.status !== "unchanged").length;

    return (
        <div className="space-y-3">
            {/* Toolbar */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-[11px]" style={{ color: "var(--color-txt-4)" }}>
                    {t("diff.tableSummary", { rows: rows.length, cols: columns.length })}
                </p>
                <label className="flex items-center gap-1.5 cursor-pointer select-none" onClick={() => setShowOnlyChanged(v => !v)}>
                    <div
                        className="w-8 h-4 transition-colors duration-200 relative shrink-0"
                        style={{ background: showOnlyChanged ? "var(--color-primary-500)" : "var(--color-ink-500)" }}
                    >
                        <span
                            className="absolute top-0.5 w-3 h-3 bg-white shadow transition-transform duration-200"
                            style={{ transform: showOnlyChanged ? "translateX(16px)" : "translateX(2px)" }}
                        />
                    </div>
                    <span className="text-[10px] whitespace-nowrap" style={{ color: "var(--color-txt-3)" }}>
                        Samo promene ({changedCount})
                    </span>
                </label>
            </div>

            {/* Scrollable table */}
            <div className="diff-table overflow-auto max-h-[50vh]" style={{ border: "1px solid var(--color-border-hi)" }}>
                <table className="w-full text-[11px] border-collapse min-w-max">
                    <thead className="sticky top-0 z-50">
                        <tr style={{ background: "var(--color-ink-400)" }}>
                            <th className="text-left px-3 py-2 text-[10px] font-semibold uppercase whitespace-nowrap min-w-30"
                                style={{ color: "var(--color-txt-4)", borderBottom: "1px solid var(--color-border-hi)", background: "var(--color-ink-400)" }}>
                                Student
                            </th>
                            {columns.map(col => (
                                <th
                                    key={col.id}
                                    className="px-3 py-2 text-[10px] font-semibold uppercase whitespace-nowrap text-center min-w-22.5"
                                    style={{
                                        borderBottom: "1px solid var(--color-border-hi)",
                                        background: col.status === "added" ? "rgba(77,214,163,0.12)"
                                            : col.status === "removed" ? "rgba(255,122,77,0.12)"
                                            : col.status === "renamed" ? "rgba(167,139,250,0.12)"
                                            : "var(--color-ink-400)",
                                        color: col.status === "added" ? "var(--color-good)"
                                            : col.status === "removed" ? "var(--color-warn)"
                                            : col.status === "renamed" ? "#a78bfa"
                                            : "var(--color-txt-4)",
                                    }}
                                >
                                    {col.status === "renamed" ? (
                                        <span title={`Preimenovano iz: ${col.oldName}`}>
                                            <span className="line-through mr-1" style={{ color: "var(--color-warn)" }}>{col.oldName}</span>
                                            {col.name}
                                        </span>
                                    ) : (
                                        <span className="flex items-center justify-center gap-1">
                                            {col.status === "added" && <span style={{ color: "var(--color-good)" }}>+</span>}
                                            {col.status === "removed" && <span style={{ color: "var(--color-warn)" }}>−</span>}
                                            {col.name}
                                        </span>
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {filteredRows.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length + 1} className="text-center py-8 text-xs" style={{ color: "var(--color-txt-4)" }}>
                                    Nema promena za prikazivanje
                                </td>
                            </tr>
                        ) : filteredRows.map((row) => {
                            const rowStyle =
                                row.status === "added" ? { background: "rgba(77,214,163,0.07)" } :
                                row.status === "removed" ? { background: "rgba(255,122,77,0.07)" } :
                                row.status === "changed" ? { background: "rgba(77,143,214,0.05)" } :
                                { background: "var(--color-ink-200)" };

                            return (
                                <tr key={row.key} style={rowStyle}>
                                    <td className="px-3 py-2 sticky left-0 z-10" style={{ ...rowStyle, borderRight: "1px solid var(--color-border)", borderBottom: "1px solid var(--color-border)" }}>
                                        <div className="flex items-center gap-1.5">
                                            {row.status === "added" && (
                                                <span className="w-3.5 h-3.5 text-[8px] font-bold flex items-center justify-center shrink-0" style={{ background: "rgba(77,214,163,0.2)", color: "var(--color-good)" }}>+</span>
                                            )}
                                            {row.status === "removed" && (
                                                <span className="w-3.5 h-3.5 text-[8px] font-bold flex items-center justify-center shrink-0" style={{ background: "rgba(255,122,77,0.2)", color: "var(--color-warn)" }}>−</span>
                                            )}
                                            <div>
                                                <p className="font-medium whitespace-nowrap" style={{ color: "var(--color-txt-1)" }}>{row.studentName}</p>
                                                {row.indexNumber && <p className="text-[9px]" style={{ color: "var(--color-txt-4)" }}>{row.indexNumber}</p>}
                                            </div>
                                        </div>
                                    </td>
                                    {columns.map(col => {
                                        const cell = row.cells[col.id];
                                        const isAdded = row.status === "added";
                                        const isRemoved = row.status === "removed";
                                        const tdStyle = { borderBottom: "1px solid var(--color-border)" };

                                        if (!cell) {
                                            return <td key={col.id} className="px-3 py-2 text-center" style={{ ...tdStyle, color: "var(--color-txt-4)" }}>—</td>;
                                        }

                                        if (isAdded) {
                                            return (
                                                <td key={col.id} className="px-3 py-2 text-center" style={tdStyle}>
                                                    {cell.new != null ? (
                                                        <span className="inline-block px-1.5 py-0.5 text-[10px] font-mono" style={{ background: "rgba(77,214,163,0.15)", color: "var(--color-good)" }}>
                                                            {cell.new}
                                                        </span>
                                                    ) : <span className="text-[10px]" style={{ color: "var(--color-txt-4)" }}>—</span>}
                                                </td>
                                            );
                                        }

                                        if (isRemoved) {
                                            return (
                                                <td key={col.id} className="px-3 py-2 text-center" style={tdStyle}>
                                                    {cell.old != null ? (
                                                        <span className="inline-block px-1.5 py-0.5 text-[10px] font-mono line-through" style={{ background: "rgba(255,122,77,0.12)", color: "var(--color-warn)" }}>
                                                            {cell.old}
                                                        </span>
                                                    ) : <span className="text-[10px]" style={{ color: "var(--color-txt-4)" }}>—</span>}
                                                </td>
                                            );
                                        }

                                        if (cell.changed) {
                                            return (
                                                <td key={col.id} className="px-3 py-2 text-center" style={tdStyle}>
                                                    <div className="flex flex-col items-center gap-0.5">
                                                        <span className="inline-block px-1.5 py-0.5 text-[10px] font-mono line-through whitespace-nowrap" style={{ background: "rgba(255,122,77,0.12)", color: "var(--color-warn)" }}>
                                                            {cell.old ?? "—"}
                                                        </span>
                                                        <span className="inline-block px-1.5 py-0.5 text-[10px] font-mono font-semibold whitespace-nowrap" style={{ background: "rgba(77,214,163,0.15)", color: "var(--color-good)" }}>
                                                            {cell.new ?? "—"}
                                                        </span>
                                                    </div>
                                                </td>
                                            );
                                        }

                                        return (
                                            <td key={col.id} className="px-3 py-2 text-center font-mono text-[10px]" style={{ ...tdStyle, ...rowStyle, color: "var(--color-txt-3)" }}>
                                                {cell.new ?? <span style={{ color: "var(--color-txt-4)" }}>—</span>}
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-3 text-[10px] pt-1" style={{ color: "var(--color-txt-4)" }}>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5" style={{ background: "rgba(77,214,163,0.2)", border: "1px solid rgba(77,214,163,0.4)" }} /> {t("diff.legendAdded")}</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5" style={{ background: "rgba(255,122,77,0.2)", border: "1px solid rgba(255,122,77,0.4)" }} /> {t("diff.legendRemoved")}</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5" style={{ background: "rgba(77,143,214,0.12)", border: "1px solid rgba(77,143,214,0.25)" }} /> {t("diff.legendChanged")}</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border)" }} /> {t("diff.legendUnchanged")}</span>
                <span className="ml-auto">{olderLabel} → {newerLabel}</span>
            </div>
        </div>
    );
}