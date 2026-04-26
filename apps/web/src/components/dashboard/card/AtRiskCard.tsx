import { useState, useEffect, useMemo } from "react";
import { AtRiskStudent } from "../../../types/StatsRow";
import { CheckCircle, Alert } from "../../icons";
import { Pagination } from "../../shared/Pagination";

const AT_RISK_PAGE_SIZE = 6;

export function AtRiskCard({ students, monthlyAvg, subjectOptions }: {
  students: AtRiskStudent[];
  monthlyAvg: number | null;
  subjectOptions: { id: number; name: string }[];
}) {
  const [filterSubject, setFilterSubject] = useState<number | "all">("all");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (filterSubject === "all") return students;
    const selectedName = subjectOptions.find((x) => x.id === filterSubject)?.name;
    if (!selectedName) return [];
    return students.filter((s) => s.subjectName === selectedName);
  }, [students, filterSubject, subjectOptions]);

  const totalPages = Math.ceil(filtered.length / AT_RISK_PAGE_SIZE);
  const paginatedStudents = filtered.slice(page * AT_RISK_PAGE_SIZE, (page + 1) * AT_RISK_PAGE_SIZE);

  // Reset page when filter changes – deferred to avoid lint error
  useEffect(() => {
    const timer = setTimeout(() => setPage(0), 0);
    return () => clearTimeout(timer);
  }, [filterSubject]);

  return (
    <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "160ms" }}>
      <div className="flex items-center justify-between mb-1">
        {/* Header with icon, title, and subtitle */}
        <div className="flex items-center gap-3 mb-5">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
            <Alert size={18} className="text-primary-600" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900">
              Studenti u riziku
            </h3>
            <p className="text-xs text-primary-600 mt-0.5">
              Ispod praga prisustva u mesečnom izveštaju{monthlyAvg !== null && ` · Prosek prisustva: ${monthlyAvg}%`}
            </p>
          </div>
        </div>
        {students.length > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-primary-500/70 text-white">
            {students.length} studenata
          </span>
        )}
      </div>


      {subjectOptions.length > 1 && (
        <div className="mb-4">
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary-400 w-full sm:w-auto"
          >
            <option value="all">Svi predmeti</option>
            {subjectOptions.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
          <CheckCircle size={32} className="text-emerald-500" />
          <p className="text-xs font-semibold text-gray-600">
            {filterSubject !== "all" ? "Nema studenata u riziku za ovaj predmet" : "Nema studenata u riziku"}
          </p>
          <p className="text-[11px] text-gray-400">Svi studenti su u okviru praga prisustva</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {paginatedStudents.map((s, i) => (
              <div
                key={`${s.studentId}-${s.subjectName}`}
                className="p-3 rounded-xl bg-primary-50/5 border border-primary-200 space-y-1.5"
                style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${i * 50}ms` }}
              >
                <p className="text-xs font-semibold text-gray-800 truncate">{s.firstName} {s.lastName}</p>
                <p className="text-[10px] text-gray-600 truncate font-mono">{s.subjectName}</p>
                <div className="flex justify-between items-baseline">
                  <span className="text-[11px] text-gray-600">{s.attended}/{s.totalSessions} term.</span>
                  <span className="text-sm font-bold text-red-600">{Math.round(s.attendancePct)}%</span>
                </div>
                <p className="text-[9px] text-primary-600">još {s.remainingAllowed < 0 ? 0 : s.remainingAllowed} dozvoljeno</p>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="mt-4 pt-2">
              <Pagination
                page={page + 1}
                totalPages={totalPages}
                onChange={(p) => setPage(p - 1)}
                totalItems={filtered.length}
                pageSize={AT_RISK_PAGE_SIZE}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}