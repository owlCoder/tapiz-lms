import { useState } from "react";
import type { AttendanceStats } from "../../models/AttendanceStats";

function pct(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

type SortKey = "name" | "count" | "ratio";
type SortDir = "asc" | "desc";

// ── Izvučeno van komponente da React ne kreira novi tip na svakom renderu ──
function SortTh({ sortKey, sortDir, colKey, onToggle, children }: {
  sortKey: SortKey;
  sortDir: SortDir;
  colKey: SortKey;
  onToggle: (k: SortKey) => void;
  children: React.ReactNode;
}) {
  return (
    <th
      className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider cursor-pointer select-none hover:text-gray-600"
      onClick={() => onToggle(colKey)}
    >
      {children}{" "}
      {sortKey === colKey ? (sortDir === "desc" ? "↓" : "↑") : ""}
    </th>
  );
}

interface Props {
  stats: AttendanceStats;
  absenceThreshold: number; // direktan broj dozvoljenih izostanaka
}

export function StudentStatsTable({ stats, absenceThreshold }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("ratio");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [search, setSearch] = useState("");

  const rows = stats.perStudent
    .map((s) => ({ ...s, count: parseInt(s.count), ratio: pct(parseInt(s.count), stats.totalSessions), absences: stats.totalSessions - parseInt(s.count) }))
    .filter((s) => !search || `${s.lastName} ${s.firstName}`.toLowerCase().includes(search.toLowerCase()) || s.indexNumber.includes(search))
    .sort((a, b) => {
      let v = 0;
      if (sortKey === "name") v = `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`);
      else if (sortKey === "count") v = a.count - b.count;
      else v = a.ratio - b.ratio;
      return sortDir === "desc" ? -v : v;
    });

  const toggle = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else { setSortKey(key); setSortDir("desc"); }
  };

  return (
    <div className="card overflow-hidden p-0">
      <div className="px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center gap-3">
        <h3 className="text-sm font-semibold text-gray-700 flex-1">Detaljna lista studenata</h3>
        <input className="input-field text-sm sm:w-52" placeholder="Pretraga po imenu / indeksu..."
          value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider w-8">#</th>
              <SortTh sortKey={sortKey} sortDir={sortDir} colKey="name"  onToggle={toggle}>Student</SortTh>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Indeks</th>
              <SortTh sortKey={sortKey} sortDir={sortDir} colKey="count" onToggle={toggle}>Prisustvo</SortTh>
              <SortTh sortKey={sortKey} sortDir={sortDir} colKey="ratio" onToggle={toggle}>%</SortTh>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.length === 0 && (
              <tr><td colSpan={6} className="text-center py-8 text-gray-400 text-sm">Nema rezultata.</td></tr>
            )}
            {rows.map((s, i) => {
              const ok   = s.absences <= absenceThreshold;
              const warn = !ok && s.absences <= absenceThreshold + 2;
              return (
                <tr key={i} className="hover:bg-gray-50/70 transition-all duration-150"
                  style={{ animation: "var(--animate-slide-in-right)", animationDelay: `${i * 20}ms` }}>
                  <td className="px-4 py-3 text-gray-400 text-xs">{i + 1}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{s.lastName} {s.firstName}</td>
                  <td className="px-4 py-3 font-mono text-gray-500 text-xs">
                    <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold mr-1">{s.smer}</span>
                    {s.indexNumber}<span className="text-gray-400">/{s.enrollmentYear}</span>
                  </td>
                  <td className="px-4 py-3"><span className="text-xs text-gray-500 font-mono">{s.count}/{stats.totalSessions}</span></td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold"
                    style={{ color: ok ? "var(--color-primary-700)" : warn ? "#d97706" : "#dc2626" }}>
                    {s.ratio}%
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      ok ? "bg-emerald-50 text-emerald-700" : warn ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600"
                    }`}>
                      {ok ? "✓ Ispunio" : warn ? "⚠ Rizik" : "✗ Nedovoljno"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
