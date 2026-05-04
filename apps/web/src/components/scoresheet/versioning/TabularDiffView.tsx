import { useState, useMemo } from "react";
import { SheetFull } from "../../../models/sheet/SheetFull";
import { computeTableDiff } from "../../../helpers/computeTableDiff";

export function TabularDiffView({ older, newer, olderLabel, newerLabel }: {
    older: SheetFull;
    newer: SheetFull;
    olderLabel: string;
    newerLabel: string;
}) {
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
                <p className="text-[11px] text-gray-500">
                    Tabelarni prikaz razlika • {rows.length} redova, {columns.length} kolona
                </p>
                <label className="flex items-center gap-1.5 cursor-pointer select-none" onClick={() => setShowOnlyChanged(v => !v)}>
                    <div
                        className={[
                            "w-8 h-4 rounded-full transition-colors duration-200 relative shrink-0",
                            showOnlyChanged ? "bg-primary-500" : "bg-gray-200",
                        ].join(" ")}
                    >
                        <span className={[
                            "absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform duration-200",
                            showOnlyChanged ? "translate-x-4" : "translate-x-0.5",
                        ].join(" ")} />
                    </div>
                    <span className="text-[10px] text-gray-600 whitespace-nowrap">
                        Samo promene ({changedCount})
                    </span>
                </label>
            </div>

            {/* Scrollable table */}
            <div className="diff-table overflow-auto rounded-xl border border-gray-200 max-h-[50vh]">
                <table className="w-full text-[11px] border-collapse min-w-max">
                    <thead className="sticky top-0 z-50">
                        <tr className="bg-gray-50">
                            <th className="text-left px-3 py-2 text-[10px] font-semibold text-gray-400 uppercase border-b border-gray-200 whitespace-nowrap bg-gray-50 min-w-30">
                                Student
                            </th>
                            {columns.map(col => (
                                <th
                                    key={col.id}
                                    className={[
                                        "px-3 py-2 text-[10px] font-semibold uppercase border-b border-gray-200 whitespace-nowrap text-center min-w-22.5 bg-gray-50",
                                        col.status === "added" ? "text-emerald-600 bg-emerald-50/60" :
                                            col.status === "removed" ? "text-red-500 bg-red-50/60" :
                                                col.status === "renamed" ? "text-violet-600 bg-violet-50/60" :
                                                    "text-gray-400",
                                    ].join(" ")}
                                >
                                    {col.status === "renamed" ? (
                                        <span title={`Preimenovano iz: ${col.oldName}`}>
                                            <span className="line-through text-red-400 mr-1">{col.oldName}</span>
                                            {col.name}
                                        </span>
                                    ) : (
                                        <span className="flex items-center justify-center gap-1">
                                            {col.status === "added" && <span className="text-emerald-500">+</span>}
                                            {col.status === "removed" && <span className="text-red-400">−</span>}
                                            {col.name}
                                        </span>
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {filteredRows.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length + 1} className="text-center py-8 text-gray-400 text-xs">
                                    Nema promena za prikazivanje
                                </td>
                            </tr>
                        ) : filteredRows.map((row,) => {
                            const rowBg =
                                row.status === "added" ? "bg-emerald-50" :
                                    row.status === "removed" ? "bg-red-50" :
                                        row.status === "changed" ? "bg-amber-50" :
                                            "bg-white";

                            return (
                                <tr key={row.key} className={rowBg}>
                                    <td className={["px-3 py-2 sticky left-0 z-10 border-r border-gray-100", rowBg].join(" ")}>
                                        <div className="flex items-center gap-1.5">
                                            {row.status === "added" && (
                                                <span className="w-3.5 h-3.5 rounded-full bg-emerald-200 text-emerald-700 text-[8px] font-bold flex items-center justify-center shrink-0">+</span>
                                            )}
                                            {row.status === "removed" && (
                                                <span className="w-3.5 h-3.5 rounded-full bg-red-200 text-red-700 text-[8px] font-bold flex items-center justify-center shrink-0">−</span>
                                            )}
                                            <div>
                                                <p className="font-medium text-gray-800 whitespace-nowrap">{row.studentName}</p>
                                                {row.indexNumber && <p className="text-[9px] text-gray-400">{row.indexNumber}</p>}
                                            </div>
                                        </div>
                                    </td>
                                    {columns.map(col => {
                                        const cell = row.cells[col.id];
                                        const isAdded = row.status === "added";
                                        const isRemoved = row.status === "removed";

                                        if (!cell) {
                                            return <td key={col.id} className="px-3 py-2 text-center text-gray-300">—</td>;
                                        }

                                        if (isAdded) {
                                            return (
                                                <td key={col.id} className="px-3 py-2 text-center">
                                                    {cell.new != null ? (
                                                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-700">
                                                            {cell.new}
                                                        </span>
                                                    ) : <span className="text-gray-300 text-[10px]">—</span>}
                                                </td>
                                            );
                                        }

                                        if (isRemoved) {
                                            return (
                                                <td key={col.id} className="px-3 py-2 text-center">
                                                    {cell.old != null ? (
                                                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-red-50 text-red-500 line-through">
                                                            {cell.old}
                                                        </span>
                                                    ) : <span className="text-gray-300 text-[10px]">—</span>}
                                                </td>
                                            );
                                        }

                                        if (cell.changed) {
                                            return (
                                                <td key={col.id} className="px-3 py-2 text-center">
                                                    <div className="flex flex-col items-center gap-0.5">
                                                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-red-50 text-red-500 line-through whitespace-nowrap">
                                                            {cell.old ?? "—"}
                                                        </span>
                                                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-700 font-semibold whitespace-nowrap">
                                                            {cell.new ?? "—"}
                                                        </span>
                                                    </div>
                                                </td>
                                            );
                                        }

                                        return (
                                            <td key={col.id} className={['px-3 py-2 text-center text-gray-500 font-mono text-[10px]', rowBg].join(" ")}>
                                                {cell.new ?? <span className="text-gray-300">—</span>}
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
            <div className="flex flex-wrap gap-3 text-[10px] text-gray-500 pt-1">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-100 border border-emerald-200" /> Dodato</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-100 border border-red-200" /> Uklonjeno</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-blue-100 border border-blue-200" /> Izmenjeno</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-white border border-gray-200" /> Nepromenjeno</span>
                <span className="ml-auto text-gray-400">{olderLabel} → {newerLabel}</span>
            </div>
        </div>
    );
}