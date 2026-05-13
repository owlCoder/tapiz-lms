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
import { RadialProgress } from "../../components/attendance/RadialProgress";
import { getPrimaryColor, buildChartData, computeStats } from "../../utils/attendance";
import { getCssVar } from "../../utils/theme";
import { Subject } from "../../models/subjects/Subject";
import { useStudentMe, useMyAttendance, useSessions } from "../../hooks/useQueries";
import { Alert, Check, User } from "../../components/icons";
import { TypeBadge } from "../../components/sessions/TypeBadge";
import type { SessionType } from "../../constants/SessionTypes";
import { ALL_SESSION_TYPES } from "../../constants/SessionTypes";
import { TypeFilterBar } from "../../components/sessions/TypeFilterBar";
import { StudentAttendanceHeatmap } from "../../components/attendance/AttendanceHeatmap";
import { SkeletonKpiCard } from "../../components/ui/skeleton/CardSkeletons";
import { Skeleton } from "../../components/ui/skeleton/Skeleton";
import { SelfEnrollmentPanel } from "../../components/subjects/SelfEnrollmentPanel";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

export default function StudentDashboard() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionType | null>(null);
  const [now] = useState(new Date());

  const { data: profile } = useStudentMe();
  const { data: attendanceData, isLoading: loading } = useMyAttendance(subjectId);
  const { data: allSessions = [] } = useSessions(subjectId);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const allAttendances = attendanceData?.attendances ?? [];
  const allTotalSessions = attendanceData?.totalSessions ?? 0;

  const availableSessionTypes = useMemo(
    () => new Set(allSessions.map(s => s.sessionType as SessionType)),
    [allSessions],
  );

  // Real session counts per type from the sessions list (not inferred from attendances)
  const totalSessionsByType = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of allSessions) map[s.sessionType] = (map[s.sessionType] ?? 0) + 1;
    return map;
  }, [allSessions]);

  const handleSubjectChange = (id: number | null) => {
    setSubjectId(id);
    setSessionTypeFilter(null);
  };

  const filteredAttendances = useMemo(() => {
    if (!sessionTypeFilter) return allAttendances;
    return allAttendances.filter(a => a.session.sessionType === sessionTypeFilter);
  }, [allAttendances, sessionTypeFilter]);

  const totalSessions = useMemo(() => {
    if (!sessionTypeFilter) return allSessions.length > 0 ? allSessions.length : allTotalSessions;
    return totalSessionsByType[sessionTypeFilter] ?? 0;
  }, [sessionTypeFilter, allSessions, allTotalSessions, totalSessionsByType]);

  const { attended, pct, missing, absenceThreshold, remainingAbsences, meetsRequirement, streak } =
    computeStats(filteredAttendances, totalSessions, selectedSubject, sessionTypeFilter);
  const p700 = getPrimaryColor(700);
  const { doughnut: doughnutData, bar: barData } = buildChartData(filteredAttendances, totalSessions, p700);

  const statCards = [
    { label: "Stopa prisustva", value: `${pct}%`, sub: `${attended}/${totalSessions} termina`, color: "text-primary-400" },
    { label: "Prisutan", value: attended, sub: "termina", color: "text-good" },
    { label: "Izostao", value: missing, sub: "termina", color: "text-warn" },
    { label: "Streak", value: streak, sub: "uzastopnih", color: "text-signal-400" },
  ];

  // Group attended sessions by type for dot-grid display
  const attendanceByType = useMemo(() => {
    const grouped: Record<string, { id: number; sessionNumber: number; recordedAt: string }[]> = {};
    const sorted = [...filteredAttendances].sort((a, b) => a.session.sessionNumber - b.session.sessionNumber);
    for (const a of sorted) {
      const type = a.session.sessionType;
      if (!grouped[type]) grouped[type] = [];
      grouped[type].push({ id: a.id, sessionNumber: a.session.sessionNumber, recordedAt: a.recordedAt });
    }
    return grouped;
  }, [filteredAttendances]);

  // Per-type breakdown stats across ALL attendances (ignores active filter)
  const perTypeStats = useMemo(() => {
    return ALL_SESSION_TYPES
      .filter(type => availableSessionTypes.has(type))
      .map(type => {
        const typeAttendances = allAttendances.filter(a => a.session.sessionType === type);
        const typeTotal = totalSessionsByType[type] ?? 0;
        const typePct = typeTotal > 0 ? Math.round((typeAttendances.length / typeTotal) * 100) : 0;
        return { type, attended: typeAttendances.length, total: typeTotal, pct: typePct };
      });
  }, [allAttendances, availableSessionTypes, totalSessionsByType]);

  const dateStr = now.toLocaleDateString("sr-Latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<User size={18} className="text-primary-400 mt-1" />}
          title={profile ? `Dobrodošli, ${profile.firstName}` : "Moj pregled"}
          subtitle={"Danas je " + dateStr}
          className="flex-row! justify-between! items-start!"
        />

        <SelfEnrollmentPanel />

        {/* Subject picker */}
        <div className="border border-border bg-ink-200" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}>
          <div className="border-b border-border px-4 py-2.5">
            <span className="font-mono text-[10px] tracking-widest uppercase text-txt-3">Predmet</span>
          </div>
          <div className="px-4 py-3">
            <SubjectSelector value={subjectId} onChange={handleSubjectChange} onSubjectChange={setSelectedSubject} role="student" className="w-full" />
          </div>
        </div>

        {loading && (
          <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map(i => <SkeletonKpiCard key={i} delay={i * 80} />)}
            </div>
            <div className="border border-border bg-ink-200 flex flex-col sm:flex-row gap-6 items-center py-8 px-6">
              <Skeleton className="h-32 w-32 rounded-full shrink-0" />
              <div className="flex-1 space-y-2 w-full">
                <Skeleton className="h-4 w-48" /><Skeleton className="h-3 w-64" /><Skeleton className="h-3 w-40" />
              </div>
            </div>
            <div className="border border-border bg-ink-200 p-5">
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
            {/* Type filter bar */}
            {availableSessionTypes.size > 1 && (
              <div className="flex justify-end">
                <TypeFilterBar
                  active={sessionTypeFilter}
                  available={availableSessionTypes}
                  onChange={setSessionTypeFilter}
                />
              </div>
            )}

            {/* KPI cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {statCards.map((k, i) => (
                <div
                  key={k.label}
                  className="border border-border bg-ink-200 text-center py-5 hover:border-border-hi hover:bg-ink-300 transition-colors"
                  style={{ animation: "var(--animate-count-up)", animationDelay: `${i * 80}ms` }}
                >
                  <p className={`text-2xl font-bold font-mono ${k.color}`}>{k.value}</p>
                  <p className="font-mono text-[10px] mt-1.5 uppercase tracking-widest text-txt-3">{k.label}</p>
                  <p className="text-xs mt-0.5 text-txt-4">{k.sub}</p>
                </div>
              ))}
            </div>

            {/* Per-type breakdown strip (only shown when viewing "Svi vidovi") */}
            {!sessionTypeFilter && perTypeStats.length > 1 && (
              <div
                className="border border-border bg-ink-200"
                style={{ animation: "var(--animate-fade-in-up)", animationDelay: "200ms" }}
              >
                <div className="border-b border-border px-4 py-2.5">
                  <span className="font-mono text-[10px] tracking-widest uppercase text-txt-3">Prisustvo po tipu</span>
                </div>
                <div className="divide-y divide-[var(--color-border)]">
                  {perTypeStats.map(({ type, attended: a, total, pct: p }) => (
                    <div key={type} className="flex items-center gap-4 px-4 py-2.5">
                      <div className="w-36 shrink-0">
                        <TypeBadge type={type} />
                      </div>
                      <div className="flex-1 h-1.5 bg-[var(--color-ink-400)] overflow-hidden">
                        <div
                          className="h-full transition-all duration-700"
                          style={{
                            width: `${p}%`,
                            backgroundColor: p >= 70 ? "var(--color-good)" : p >= 50 ? "var(--color-warn)" : "#ef4444",
                          }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-txt-2 w-16 text-right shrink-0">
                        {a}/{total} · {p}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {totalSessions > 0 && (
              <>
                {/* Two-column row: Ukupno prisustvo + Heatmap */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Prisustvo card */}
                  <div
                    className="border border-border bg-ink-200"
                    style={{ animation: "var(--animate-fade-in-up)", animationDelay: "320ms" }}
                  >
                    <div className="border-b border-border px-4 py-2.5 flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-widest uppercase text-txt-3">
                        {sessionTypeFilter ? sessionTypeFilter : "Ukupno prisustvo"}
                      </span>
                      {meetsRequirement ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-[var(--color-good)]/30 bg-[var(--color-good)]/10 text-[var(--color-good)]">
                          <Check size={10} />Uslov ispunjen
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-[var(--color-warn)]/30 bg-[var(--color-warn)]/10 text-[var(--color-warn)]">
                          <Alert size={10} />{remainingAbsences > 0 ? `Još ${remainingAbsences} dozvoljenih` : "Prekoračen prag!"}
                        </span>
                      )}
                    </div>
                    <div className="p-5 flex flex-col sm:flex-row items-center gap-6">
                      <div className="relative shrink-0">
                        <RadialProgress pct={pct} size={120} />
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-xl font-bold font-mono text-txt-1">{pct}%</span>
                          <span className="font-mono text-[10px] text-txt-4">prisustvo</span>
                        </div>
                      </div>
                      <div className="flex-1 w-full space-y-3">
                        <div className="w-full bg-[var(--color-ink-400)] h-2 overflow-hidden">
                          <div
                            className="h-2"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: meetsRequirement
                                ? "var(--color-good)"
                                : missing > absenceThreshold + 2 ? "#ef4444" : "var(--color-warn)",
                              transition: "width 1.2s ease",
                            }}
                          />
                        </div>
                        <div className="flex justify-between font-mono text-[10px] text-txt-4">
                          <span>0 izost.</span>
                          <span className="text-[var(--color-warn)]">{absenceThreshold} izost. (prag)</span>
                          <span>{totalSessions} termina</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Heatmap card */}
                  <div
                    className="border border-border bg-ink-200"
                    style={{ animation: "var(--animate-fade-in-up)", animationDelay: "380ms" }}
                  >
                    <div className="border-b border-border px-4 py-2.5">
                      <span className="font-mono text-[10px] tracking-widest uppercase text-txt-3">Aktivnost po danu</span>
                    </div>
                    <div className="p-4">
                      <StudentAttendanceHeatmap
                        attendances={allAttendances}
                        totalSessions={totalSessions}
                        sessionTypeFilter={sessionTypeFilter}
                      />
                    </div>
                  </div>
                </div>

                {/* Three-column row: Bar, Doughnut, Dot grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {/* Bar chart */}
                  <div
                    className="border border-border bg-ink-200"
                    style={{ animation: "var(--animate-slide-in-left)", animationDelay: "400ms" }}
                  >
                    <div className="border-b border-border px-4 py-2.5">
                      <span className="font-mono text-[10px] tracking-widest uppercase text-txt-3">Prisustvo po terminu</span>
                    </div>
                    <div className="p-4 w-full overflow-x-auto">
                      <div style={{ minWidth: `${Math.max(totalSessions * 36, 200)}px`, minHeight: "160px" }}>
                        <Bar
                          data={barData}
                          options={{
                            responsive: true,
                            maintainAspectRatio: true,
                            plugins: { legend: { display: false } },
                            scales: {
                              y: { display: false, min: 0, max: 1 },
                              x: {
                                grid: { display: false },
                                ticks: { font: { size: 11 }, color: getCssVar("--color-txt-4") },
                                border: { color: getCssVar("--color-border-hi") },
                              },
                            },
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Doughnut chart */}
                  <div
                    className="border border-border bg-ink-200 flex flex-col"
                    style={{ animation: "var(--animate-fade-in)", animationDelay: "400ms" }}
                  >
                    <div className="border-b border-border px-4 py-2.5">
                      <span className="font-mono text-[10px] tracking-widest uppercase text-txt-3">Prisutan / Izostao</span>
                    </div>
                    <div className="flex-1 p-4 flex flex-col items-center justify-center">
                      <div className="w-40 h-40 sm:w-44 sm:h-44">
                        <Doughnut
                          data={doughnutData}
                          options={{
                            responsive: true,
                            maintainAspectRatio: true,
                            plugins: {
                              legend: {
                                position: "bottom",
                                labels: { boxWidth: 10, font: { size: 11 }, color: getCssVar("--color-txt-3") },
                              },
                            },
                            cutout: "75%",
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Evidentirani termini — dot grid po tipu */}
                  <div
                    className="border border-border bg-ink-200"
                    style={{ animation: "var(--animate-slide-in-right)", animationDelay: "400ms" }}
                  >
                    <div className="border-b border-border px-4 py-2.5 flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-widest uppercase text-txt-3">Evidentirani termini</span>
                      {attended > 0 && (
                        <span className="font-mono text-[10px] text-primary-400 border border-primary-400/30 px-1.5 py-0.5">
                          {attended}
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      {filteredAttendances.length === 0 ? (
                        <p className="text-sm text-center py-4 text-txt-4">
                          Nemate evidentiranih prisustva{sessionTypeFilter ? ` za ${sessionTypeFilter}` : ""}.
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {ALL_SESSION_TYPES.filter((type) => attendanceByType[type]?.length).map((type) => {
                            const entries = attendanceByType[type];
                            return (
                              <div key={type}>
                                <div className="flex items-center justify-between mb-2">
                                  <TypeBadge type={type} />
                                  <span className="font-mono text-[10px] text-txt-4">
                                    {entries.length} termin{entries.length === 1 ? "" : "a"}
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {entries.map((e) => (
                                    <div
                                      key={e.id}
                                      title={
                                        new Date(e.recordedAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })
                                        + " "
                                        + new Date(e.recordedAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })
                                      }
                                      className="w-7 h-7 font-mono text-[11px] flex items-center justify-center border border-[var(--color-good)]/30 bg-[var(--color-good)]/10 text-[var(--color-good)] cursor-default hover:border-[var(--color-good)]/60 transition-colors"
                                    >
                                      {e.sessionNumber}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
