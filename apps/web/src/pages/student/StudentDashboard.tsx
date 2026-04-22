// pages/student/StudentDashboard.tsx
import { useState, useMemo } from "react";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Title, Tooltip, Legend, ArcElement,
} from "chart.js";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { Pagination } from "../../components/shared/Pagination";
import { RadialProgress } from "../../components/attendance/RadialProgress";
import { getPrimaryColor, buildChartData, computeStats } from "../../utils/attendance";
import { SkeletonKpiCard, Skeleton } from "../../components/ui/feedback/Skeleton";
import { Subject } from "../../models/subjects/Subject";
import { useStudentMe, useMyAttendance } from "../../hooks/useQueries";
import { Alert, Check, Clock, User } from "../../components/icons";
import { TypeBadge } from "../../components/sessions/TypeBadge";
import type { SessionType } from "../../constants/SessionTypes";
import { TypeFilterBar } from "../../components/sessions/TypeFilterBar";
import { StudentAttendanceHeatmap } from "../../components/attendance/AttendanceHeatmap";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

function pad(n: number) { return String(n).padStart(2, "0"); }

const ATTENDANCE_PAGE_SIZE = 6;

export default function StudentDashboard() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionType | null>(null);
  const [now] = useState(new Date());
  const [attendancePage, setAttendancePage] = useState(0);

  const { data: profile } = useStudentMe();
  const { data: attendanceData, isLoading: loading } = useMyAttendance(subjectId);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const allAttendances = attendanceData?.attendances ?? [];
  const allTotalSessions = attendanceData?.totalSessions ?? 0;

  const availableSessionTypes = useMemo(
    () => new Set(allAttendances.map(a => a.session.sessionType as SessionType)),
    [allAttendances],
  );

  const handleSubjectChange = (id: number | null) => {
    setSubjectId(id);
    setSessionTypeFilter(null);
    setAttendancePage(0);
  };

  const filteredAttendances = useMemo(() => {
    if (!sessionTypeFilter) return allAttendances;
    return allAttendances.filter(a => a.session.sessionType === sessionTypeFilter);
  }, [allAttendances, sessionTypeFilter]);

  const totalSessions = useMemo(() => {
    if (!sessionTypeFilter) return allTotalSessions;
    return new Set(filteredAttendances.map(a => a.session.sessionNumber)).size;
  }, [sessionTypeFilter, filteredAttendances, allTotalSessions]);

  const { attended, pct, missing, absenceThreshold, remainingAbsences, meetsRequirement, streak } =
    computeStats(filteredAttendances, totalSessions, selectedSubject, sessionTypeFilter);
  const p700 = getPrimaryColor(700);
  const { doughnut: doughnutData, bar: barData } = buildChartData(filteredAttendances, totalSessions, p700);

  const statCards = [
    { label: "Stopa prisustva", value: `${pct}%`, sub: `${attended}/${totalSessions} termina`, color: "text-primary-700" },
    { label: "Prisutan", value: attended, sub: "termina", color: "text-emerald-600" },
    { label: "Izostao", value: missing, sub: "termina", color: "text-red-500" },
    { label: "Streak", value: streak, sub: "uzastopnih", color: "text-amber-600" },
  ];

  // Pagination for attended sessions list
  const sortedAttendances = useMemo(() => {
    return [...filteredAttendances].sort((a, b) => b.session.sessionNumber - a.session.sessionNumber);
  }, [filteredAttendances]);

  const totalPages = Math.ceil(sortedAttendances.length / ATTENDANCE_PAGE_SIZE);
  const paginatedAttendances = sortedAttendances.slice(
    attendancePage * ATTENDANCE_PAGE_SIZE,
    (attendancePage + 1) * ATTENDANCE_PAGE_SIZE
  );

  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const timeShort = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<User size={18} className="text-primary-600 mt-1" />}
          title={profile ? `Dobrodošli, ${profile.firstName}` : "Moj pregled"}
          subtitle={profile ? `${profile.smer} · ${profile.indexNumber}` : "Prisustvo na predmetima"}
          action={
            <div className="flex items-center gap-1.5 shrink-0">
              <Clock size={16} className="text-primary-500" />
              <span className="text-xl sm:text-2xl font-mono font-semibold text-gray-800 whitespace-nowrap">
                <span className="hidden sm:inline">{timeStr}</span>
                <span className="sm:hidden">{timeShort}</span>
              </span>
            </div>
          }
          className="flex-row! justify-between! items-start!"
        />

        <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-2">Predmet</label>
          <SubjectSelector value={subjectId} onChange={handleSubjectChange} onSubjectChange={setSelectedSubject} role="student" className="w-full" />
        </div>

        {loading && (
          <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map(i => <SkeletonKpiCard key={i} delay={i * 80} />)}
            </div>
            <div className="card flex flex-col sm:flex-row gap-6 items-center py-8">
              <Skeleton className="h-32 w-32 rounded-full shrink-0" />
              <div className="flex-1 space-y-2 w-full">
                <Skeleton className="h-4 w-48" /><Skeleton className="h-3 w-64" /><Skeleton className="h-3 w-40" />
              </div>
            </div>
            <div className="card">
              <Skeleton className="h-4 w-32 mb-4" />
              <div className="flex items-end gap-1.5 h-32">
                {[50, 70, 40, 85, 60, 75, 45, 90, 55, 65].map((h, i) => (
                  <div key={i} className="skeleton flex-1 rounded-t" style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
          </div>
        )}

        {!loading && subjectId && (
          <>
            {availableSessionTypes.size > 1 && (
              <div className="flex justify-end">
                <TypeFilterBar
                  active={sessionTypeFilter}
                  available={availableSessionTypes}
                  onChange={setSessionTypeFilter}
                />
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {statCards.map((k, i) => (
                <div key={k.label} className="card text-center py-4 card-hover" style={{ animation: "var(--animate-count-up)", animationDelay: `${i * 80}ms` }}>
                  <p className={`text-2xl font-bold ${k.color}`}>{k.value}</p>
                  <p className="text-xs mt-1 uppercase tracking-wide">{k.label}</p>
                  <p className="text-xs mt-0.5">{k.sub}</p>
                </div>
              ))}
            </div>

            {/* Two‑column row: Ukupno prisustvo card + Heatmap */}
            {totalSessions > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Ukupno prisustvo card */}
                <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "320ms" }}>
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="relative shrink-0">
                      <RadialProgress pct={pct} size={120} />
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xl font-bold text-gray-900">{pct}%</span>
                        <span className="text-xs">prisustvo</span>
                      </div>
                    </div>
                    <div className="flex-1 w-full">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-gray-800">
                          {sessionTypeFilter ? `Prisustvo — ${sessionTypeFilter}` : "Ukupno prisustvo"}
                        </span>
                        {meetsRequirement ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                            <Check size={12} />Uslov ispunjen
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
                            <Alert size={12} />{remainingAbsences > 0 ? `Još ${remainingAbsences} dozvoljenih izost.` : "Prekoračen prag!"}
                          </span>
                        )}
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                        <div className="h-3 rounded-full" style={{ width: `${pct}%`, backgroundColor: meetsRequirement ? "var(--color-primary-700)" : missing > absenceThreshold + 2 ? "#ef4444" : "#f59e0b", transition: "width 1.2s ease" }} />
                      </div>
                      <div className="flex justify-between text-xs mt-1">
                        <span>0 izost.</span><span className="text-amber-600 font-medium">{absenceThreshold} izost. (prag)</span><span>{totalSessions} izost.</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Heatmap card */}
                <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "380ms" }}>
                  <StudentAttendanceHeatmap
                    attendances={allAttendances}
                    totalSessions={totalSessions}
                    sessionTypeFilter={sessionTypeFilter}
                  />
                </div>
              </div>
            )}

            {/* Three‑column row: Bar, Doughnut, Evidentirani termini */}
            {totalSessions > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Bar chart */}
                <div className="card" style={{ animation: "var(--animate-slide-in-left)", animationDelay: "400ms" }}>
                  <h3 className="text-sm font-semibold text-gray-700 mb-1">Prisustvo po terminu</h3>
                  <p className="text-xs text-primary-500 mb-4">Evidentirana prisustva</p>
                  <div className="w-full overflow-x-auto">
                    <div style={{ minWidth: `${Math.max(totalSessions * 36, 200)}px`, minHeight: "160px" }}>
                      <Bar data={barData} options={{ responsive: true, maintainAspectRatio: true, plugins: { legend: { display: false } }, scales: { y: { display: false, min: 0, max: 1 }, x: { grid: { display: true }, ticks: { font: { size: 11 }, color: "rgba(148, 163, 184, 0.90)" } } } }} />
                    </div>
                  </div>
                </div>

                {/* Doughnut chart */}
                <div className="card flex flex-col items-center" style={{ animation: "var(--animate-fade-in)", animationDelay: "400ms" }}>
                  <h3 className="text-sm font-semibold mb-1 self-start">Prisutan - Izostao</h3>
                  <p className="text-xs text-primary-500 mb-4 self-start">Ukupno {totalSessions} termina</p>
                  <div className="w-full flex justify-center">
                    <div className="w-40 h-40 sm:w-44 sm:h-44">
                      <Doughnut data={doughnutData} options={{ responsive: true, maintainAspectRatio: true, plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 12 }, color: "rgba(148, 163, 184, 0.90)" } } }, cutout: "75%" }} />
                    </div>
                  </div>
                </div>

                {/* Evidentirani termini (paginated) */}
                <div className="card" style={{ animation: "var(--animate-slide-in-right)", animationDelay: "400ms" }}>
                  <h3 className="text-sm font-semibold mb-3">
                    Evidentirani termini
                    {attended > 0 && <span className="ml-2 text-xs font-normal bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full">{attended}</span>}
                  </h3>
                  {filteredAttendances.length === 0 ? (
                    <p className="text-sm text-center py-4">Nemate evidentiranih prisustva{sessionTypeFilter ? ` za ${sessionTypeFilter}` : ""}.</p>
                  ) : (
                    <>
                      <div className="divide-y divide-primary-50">
                        {paginatedAttendances.map((a, i) => (
                          <div key={a.id} className="flex items-center justify-between py-2.5 transition-colors hover:bg-gray-50 px-1" style={{ animation: "var(--animate-slide-in-right)", animationDelay: `${i * 30}ms` }}>
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center transition-transform hover:scale-110">
                                <span className="text-xs font-bold text-primary-700">#{a.session.sessionNumber}</span>
                              </div>
                              <div>
                                <span className="text-sm font-medium text-gray-800">Termin {a.session.sessionNumber}</span>
                                <div className="mt-0.5">
                                  <TypeBadge type={a.session.sessionType as SessionType} />
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-primary-700">
                                {new Date(a.recordedAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}
                              </p>
                              <p className="text-xs">
                                {new Date(a.recordedAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                      {totalPages > 1 && (
                        <div className="mt-4 pt-2">
                          <Pagination
                            page={attendancePage + 1}
                            totalPages={totalPages}
                            onChange={(p) => setAttendancePage(p - 1)}
                            totalItems={sortedAttendances.length}
                            pageSize={ATTENDANCE_PAGE_SIZE}
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}