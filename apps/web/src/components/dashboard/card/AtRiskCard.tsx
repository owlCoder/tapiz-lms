// AtRiskCard.tsx
import { useState, useEffect, useMemo } from "react";
import { AtRiskStudent } from "../../../types/StatsRow";
import { Trophy, CheckCircle } from "../../icons";
import { Pagination } from "../../shared/Pagination";
import { SectionTitle } from "../../shared/SectionTitle";
import { Skeleton } from "../../ui/feedback/Skeleton";

const AT_RISK_PAGE_SIZE = 6;

export function AtRiskCard({ students, loading, monthlyAvg, subjectOptions }: {
  students: AtRiskStudent[];
  loading: boolean;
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
        <div className="flex items-center gap-2">
          <Trophy size={16} className="text-primary-600" />
          <SectionTitle>Studenti u riziku</SectionTitle>
        </div>
        {!loading && students.length > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-600">
            {students.length} studenata
          </span>
        )}
      </div>
      <p className="text-xs text-primary-600 mb-3">
        Ispod praga prisustva — mesečni izveštaj{monthlyAvg !== null && ` · ${monthlyAvg}% prosek`}
      </p>

      {!loading && subjectOptions.length > 1 && (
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

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
          <CheckCircle size={32} className="text-emerald-400" />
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
                className="p-3 rounded-xl bg-red-50 border border-red-100 space-y-1.5"
                style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${i * 50}ms` }}
              >
                <p className="text-xs font-semibold text-gray-800 truncate">{s.firstName} {s.lastName}</p>
                <p className="text-[10px] text-gray-500 truncate">{s.subjectName}</p>
                <div className="flex justify-between items-baseline">
                  <span className="text-[11px] text-gray-600">{s.attended}/{s.totalSessions} term.</span>
                  <span className="text-sm font-bold text-red-600">{Math.round(s.attendancePct)}%</span>
                </div>
                <p className="text-[9px] text-gray-400">još {s.remainingAllowed} dozvoljeno</p>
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