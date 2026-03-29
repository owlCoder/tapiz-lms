import { useMemo, useState, type ReactNode } from "react";
import type { AttendanceStats } from "../../models/AttendanceStats";

function pct(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

type SortKey = "student" | "index" | "count" | "ratio" | "status";
type SortDir = "asc" | "desc";

type Row = {
  lastName: string;
  firstName: string;
  indexNumber: string;
  enrollmentYear: number | string;
  smer: string;
  count: number;
  ratio: number;
  absences: number;
  status: "Ispunio" | "Rizik" | "Nedovoljno";
};

function SortTh({
  sortKey,
  sortDir,
  colKey,
  onToggle,
  children,
}: {
  sortKey: SortKey;
  sortDir: SortDir;
  colKey: SortKey;
  onToggle: (k: SortKey) => void;
  children: ReactNode;
}) {
  return (
    <th
      className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider cursor-pointer select-none hover:text-gray-600"
      onClick={() => onToggle(colKey)}
    >
      {children} {sortKey === colKey ? (sortDir === "desc" ? "↓" : "↑") : ""}
    </th>
  );
}

interface Props {
  stats: AttendanceStats;
  absenceThreshold: number;
}

export function StudentStatsTable({ stats, absenceThreshold }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("index");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [search, setSearch] = useState("");

  const rows = useMemo(() => {
    const normalized = stats.perStudent.map((s) => {
      const count = Number(s.count);
      const ratio = pct(count, stats.totalSessions);
      const absences = stats.totalSessions - count;

      let status: "Ispunio" | "Rizik" | "Nedovoljno";

      if (absences <= absenceThreshold) {
        status = "Ispunio";
      } else if (absences <= absenceThreshold - 1) {
        status = "Rizik";
      } else {
        status = "Nedovoljno";
      }

      console.log(absences,  absenceThreshold)

      const ok = status === "Ispunio";
      const warn = status === "Rizik";

      return {
        ...s,
        count,
        ratio,
        absences,
        status: ok ? "Ispunio" : warn ? "Rizik" : "Nedovoljno",
      } as Row;
    });

    const filtered = normalized.filter((s) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;

      return (
        `${s.lastName} ${s.firstName}`.toLowerCase().includes(q) ||
        s.indexNumber.toLowerCase().includes(q)
      );
    });

    const statusOrder: Record<Row["status"], number> = {
      Ispunio: 0,
      Rizik: 1,
      Nedovoljno: 2,
    };

    const sorted = [...filtered].sort((a, b) => {
      let v = 0;

      switch (sortKey) {
        case "student":
          v = `${a.lastName} ${a.firstName}`.localeCompare(
            `${b.lastName} ${b.firstName}`,
            "sr",
            { sensitivity: "base" }
          );
          break;

        case "index":
          v =
            Number(a.indexNumber) - Number(b.indexNumber) ||
            Number(a.enrollmentYear) - Number(b.enrollmentYear) ||
            a.smer.localeCompare(b.smer, "sr", { sensitivity: "base" });
          break;

        case "count":
          v = a.count - b.count;
          break;

        case "ratio":
          v = a.ratio - b.ratio;
          break;

        case "status":
          v = statusOrder[a.status] - statusOrder[b.status];
          break;
      }

      return sortDir === "asc" ? v : -v;
    });

    return sorted;
    
  }, [stats.perStudent, stats.totalSessions, absenceThreshold, search, sortKey, sortDir]);

  const toggle = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "index" ? "asc" : "desc");
    }
  };

  return (
    <div className="card overflow-hidden p-0">
      <div className="px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center gap-3">
        <h3 className="text-sm font-semibold text-gray-700 flex-1">
          Detaljna lista studenata
        </h3>
        <input
          className="input-field text-sm sm:w-52"
          placeholder="Pretraga po imenu / indeksu..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider w-8">
                #
              </th>
              <SortTh sortKey={sortKey} sortDir={sortDir} colKey="student" onToggle={toggle}>
                Student
              </SortTh>
              <SortTh sortKey={sortKey} sortDir={sortDir} colKey="index" onToggle={toggle}>
                Indeks
              </SortTh>
              <SortTh sortKey={sortKey} sortDir={sortDir} colKey="count" onToggle={toggle}>
                Prisustvo
              </SortTh>
              <SortTh sortKey={sortKey} sortDir={sortDir} colKey="ratio" onToggle={toggle}>
                %
              </SortTh>
              <SortTh sortKey={sortKey} sortDir={sortDir} colKey="status" onToggle={toggle}>
                Status
              </SortTh>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-50">
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-8 text-gray-400 text-sm">
                  Nema rezultata.
                </td>
              </tr>
            )}

            {rows.map((s, i) => {
              const ok = s.status === "Ispunio";
              const warn = s.status === "Rizik";

              return (
                <tr
                  key={`${s.indexNumber}-${s.enrollmentYear}-${i}`}
                  className="hover:bg-gray-50/70 transition-all duration-150"
                  style={{
                    animation: "var(--animate-slide-in-right)",
                    animationDelay: `${i * 20}ms`,
                  }}
                >
                  <td className="px-4 py-3 text-gray-400 text-xs">{i + 1}</td>

                  <td className="px-4 py-3 font-medium text-gray-900">
                    {s.lastName} {s.firstName}
                  </td>

                  <td className="px-4 py-3 font-mono text-gray-500 text-xs">
                    <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold mr-1">
                      {s.smer} {s.indexNumber}/{s.enrollmentYear}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <span className="text-xs text-gray-500 font-mono">
                      {s.count}/{stats.totalSessions}
                    </span>
                  </td>

                  <td
                    className="px-4 py-3 font-mono text-xs font-semibold"
                    style={{
                      color: ok ? "var(--color-primary-700)" : warn ? "#d97706" : "#dc2626",
                    }}
                  >
                    {s.ratio}%
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        ok
                          ? "bg-emerald-50 text-emerald-700"
                          : warn
                          ? "bg-amber-50 text-amber-700"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {s.status}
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