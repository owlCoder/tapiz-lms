import { useState, useEffect, useMemo } from "react";
import type { AtRiskStudent } from "../../../../shared/types/StatsRow";
import { Alert } from "../../../../shared/components/icons";
import { AllPresentState } from "../../../../shared/components/shared/AllPresentState";
import { Pagination } from "../../../../shared/components/shared/Pagination";

const AT_RISK_PAGE_SIZE = 6;

export function AtRiskCard({
  students,
  monthlyAvg,
  subjectOptions,
}: {
  students: AtRiskStudent[];
  monthlyAvg: number | null;
  subjectOptions: { id: number; name: string; academicYear?: string }[];
}) {
  const [filterSubject, setFilterSubject] = useState<number | "all">("all");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (filterSubject === "all") return students;

    const selectedName = subjectOptions.find(
      (x) => x.id === filterSubject,
    )?.name;

    if (!selectedName) return [];

    return students.filter((s) => s.subjectName === selectedName);
  }, [students, filterSubject, subjectOptions]);

  const totalPages = Math.ceil(filtered.length / AT_RISK_PAGE_SIZE);

  const paginatedStudents = filtered.slice(
    page * AT_RISK_PAGE_SIZE,
    (page + 1) * AT_RISK_PAGE_SIZE,
  );

  // Reset page when filter changes – deferred to avoid lint error
  useEffect(() => {
    const timer = setTimeout(() => setPage(0), 0);

    return () => clearTimeout(timer);
  }, [filterSubject]);

  return (
    <div
      className="animate-fade-in-up flex flex-col border border-border bg-ink-200"
      style={{ animationDelay: "160ms" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border px-[18px] py-[14px]">
        <div className="flex items-center gap-[10px]">
          <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
            <Alert size={16} />
          </div>

          <div>
            <div className="font-display text-sm font-semibold text-txt-1">
              Studenti u riziku
            </div>

            <div className="kicker mt-0.5 text-txt-3">
              {monthlyAvg !== null
                ? `Prosek prisustva: ${monthlyAvg}%`
                : "Mesecni podaci"}
            </div>
          </div>
        </div>

        {students.length > 0 && (
          <span className="whitespace-nowrap bg-primary-300 px-[10px] py-[3px] font-mono text-[11px] font-semibold text-black">
            {students.length} studenata
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-[14px] px-[18px] py-[14px]">
        {subjectOptions.length > 1 && (
          <select
            value={filterSubject}
            onChange={(e) =>
              setFilterSubject(
                e.target.value === "all"
                  ? "all"
                  : Number(e.target.value),
              )
            }
            className="w-full px-2 py-1 font-mono text-[11px] sm:w-auto"
          >
            <option value="all">Svi predmeti</option>

            {subjectOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}{s.academicYear ? ` ${s.academicYear}` : ""}
              </option>
            ))}
          </select>
        )}

        {filtered.length === 0 ? (
          <AllPresentState
            message={
              filterSubject !== "all"
                ? "Nema studenata u riziku za ovaj predmet"
                : "Nema studenata u riziku"
            }
            sub="Svi studenti su u okviru praga prisustva"
          />
        ) : (
          <>
            <div
              className="grid bg-border grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
            >
              {paginatedStudents.map((s, i) => (
                <div
                  key={`${s.studentId}-${s.subjectName}`}
                  className="animate-fade-in-up flex flex-col gap-1 bg-ink-200 border border-primary-100 px-3 py-[10px]"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <div className="truncate text-xs font-semibold text-txt-1">
                    {s.firstName} {s.lastName}
                  </div>

                  <div className="truncate font-mono text-[9px] text-txt-4">
                    {s.subjectName}
                  </div>

                  <div className="mt-0.5 flex items-baseline justify-between">
                    <span className="font-mono text-[10px] text-txt-3">
                      {s.attended}/{s.totalSessions} term.
                    </span>

                    <span className="font-mono text-[13px] font-bold text-warn">
                      {Math.round(s.attendancePct)}%
                    </span>
                  </div>

                  <div className="font-mono text-[9px] text-primary-300">
                    još{" "}
                    {s.remainingAllowed < 0
                      ? 0
                      : s.remainingAllowed}{" "}
                    dozvoljeno
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-auto border-t border-border pt-3">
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
    </div>
  );
}