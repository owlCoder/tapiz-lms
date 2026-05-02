// Responsive table/card list of QR no-show students.
import { Pagination } from "../shared/Pagination";
import type { QrNoShowStudent } from "../../models/attendance/QrNoShow";
import { ALL_SESSION_TYPES, TYPE_COLORS } from "../../constants/SessionTypes";
import type { SessionType } from "../../constants/SessionTypes";

interface Props {
  students: QrNoShowStudent[];
  totalItems: number;
  totalSessions: number;
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (p: number) => void;
}

function AttendanceBar({ attended, total }: { attended: number; total: number }) {
  if (total === 0) return <span className="text-xs text-gray-300">—</span>;
  const pct = Math.round((attended / total) * 100);
  const color = pct === 0 ? "bg-red-400" : pct < 25 ? "bg-amber-400" : "bg-emerald-400";
  return (
    <div className="flex items-center gap-2 min-w-[80px]">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[10px] text-gray-500 font-mono whitespace-nowrap">
        {attended}/{total}
      </span>
    </div>
  );
}

function TypeBreakdown({ byType }: { byType: QrNoShowStudent["byType"] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {ALL_SESSION_TYPES.filter((t) => byType[t]?.total > 0).map((t) => {
        const { attended, total } = byType[t];
        const colorCls = TYPE_COLORS[t as SessionType] ?? "bg-gray-100 text-gray-600";
        return (
          <span
            key={t}
            title={`${t}: ${attended}/${total}`}
            className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md ${colorCls}`}
          >
            {t.split(" ")[0]}
            <span className="font-mono opacity-70">{attended}/{total}</span>
          </span>
        );
      })}
    </div>
  );
}

export function NoShowTable({ students, totalItems, totalSessions, page, totalPages, pageSize, onPageChange }: Props) {
  if (students.length === 0) {
    return (
      <div className="card text-center py-12 text-gray-400">
        <p className="text-sm">Nema studenata koji odgovaraju ovom filteru.</p>
      </div>
    );
  }

  return (
    <div className="card p-0 overflow-hidden">
      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Student</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Smer / Indeks</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Ukupno prisustvo</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Po tipu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {students.map((s, idx) => (
              <tr key={s.id} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}>
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-900">{s.lastName} {s.firstName}</p>
                  <p className="text-xs text-gray-400">{s.enrollmentYear}</p>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md bg-gray-100 text-gray-700">
                    {s.smer}
                  </span>
                  <span className="ml-2 text-xs text-gray-500 font-mono">{s.indexNumber}</span>
                </td>
                <td className="px-4 py-3">
                  <AttendanceBar attended={s.attendedSessions} total={totalSessions} />
                </td>
                <td className="px-4 py-3">
                  <TypeBreakdown byType={s.byType} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden divide-y divide-gray-100">
        {students.map((s) => (
          <div key={s.id} className="p-4 space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-gray-900 text-sm">{s.lastName} {s.firstName}</p>
                <p className="text-xs text-gray-400">{s.smer} · {s.indexNumber} · {s.enrollmentYear}</p>
              </div>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                s.attendedSessions === 0 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
              }`}>
                {s.attendedSessions}/{totalSessions}
              </span>
            </div>
            <AttendanceBar attended={s.attendedSessions} total={totalSessions} />
            <TypeBreakdown byType={s.byType} />
          </div>
        ))}
      </div>

      {/* Shared Pagination component */}
      <div className="px-4">
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={onPageChange}
          totalItems={totalItems}
          pageSize={pageSize}
        />
      </div>
    </div>
  );
}
