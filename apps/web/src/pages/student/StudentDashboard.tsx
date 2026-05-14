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

// ─── Per-type attendance card shown in the "Svi vidovi" overview ───────────
interface TypeAttendanceCardProps {
  type: SessionType;
  attended: number;
  total: number;
  pct: number;
  absenceThreshold: number;
  missing: number;
  onSelect: () => void;
  delayMs: number;
}

function TypeAttendanceCard({ type, attended, total, pct, absenceThreshold, missing, onSelect, delayMs }: TypeAttendanceCardProps) {
  const meetsReq = missing <= absenceThreshold;
  const remaining = Math.max(0, absenceThreshold - missing);

  return (
    <div
      className="border border-border bg-ink-200 hover:border-border-hi hover:bg-ink-300 transition-colors cursor-pointer"
      style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${delayMs}ms` }}
      onClick={onSelect}
    >
      {/* header */}
      <div className="border-b border-border px-4 py-2.5 flex items-center justify-between gap-2">
        <TypeBadge type={type} />
        {meetsReq ? (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-good/30 bg-good/10 text-good shrink-0">
            <Check size={10} />Uslov ispunjen
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-warn/30 bg-warn/10 text-warn shrink-0">
            <Alert size={10} />{remaining > 0 ? `Još ${remaining} dozvoljenih` : "Prekoračen prag!"}
          </span>
        )}
      </div>

      {/* body */}
      <div className="p-4 flex items-center gap-5">
        <div className="relative shrink-0">
          <RadialProgress pct={pct} size={80} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-base font-bold font-mono text-txt-1">{pct}%</span>
          </div>
        </div>
        <div className="flex-1 space-y-2 min-w-0">
          <div className="flex justify-between font-mono text-[11px] text-txt-3">
            <span>Prisutan</span>
            <span className="text-txt-1 font-semibold">{attended}/{total}</span>
          </div>
          <div className="w-full bg-ink-400 h-1.5 overflow-hidden">
            <div
              className="h-full"
              style={{
                width: `${pct}%`,
                backgroundColor: meetsReq
                  ? "var(--color-good)"
                  : missing > absenceThreshold + 2 ? "#ef4444" : "var(--color-warn)",
                transition: "width 1.2s ease",
              }}
            />
          </div>
          <div className="flex justify-between font-mono text-[10px] text-txt-4">
            <span>Izostao: {missing}</span>
            <span className="text-warn">Prag: {absenceThreshold}</span>
          </div>
        </div>
      </div>

      <div className="px-4 pb-3">
        <span className="font-mono text-[10px] text-txt-4 uppercase tracking-widest">
          Klikni za detalje →
        </span>
      </div>
    </div>
  );
}

// ─── Main dashboard ────────────────────────────────────────────────────────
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

  const absenceThreshold = selectedSubject?.absenceThreshold ?? 5;

  // Stats for the currently filtered view (single type)
  const { attended, pct, missing, remainingAbsences, meetsRequirement, streak } =
    computeStats(filteredAttendances, totalSessions, selectedSubject, sessionTypeFilter);

  const p700 = getPrimaryColor(700);
  const { doughnut: doughnutData, bar: barData } = buildChartData(filteredAttendances, totalSessions, p700);

  // Per-type breakdown — always computed across ALL attendances, independent of active filter
  const perTypeStats = useMemo(() => {
    return ALL_SESSION_TYPES
      .filter(type => availableSessionTypes.has(type))
      .map(type => {
        const typeAttendances = allAttendances.filter(a => a.session.sessionType === type);
        const typeTotal = totalSessionsByType[type] ?? 0;
        const typeMissing = typeTotal - typeAttendances.length;
        const typePct = typeTotal > 0 ? Math.round((typeAttendances.length / typeTotal) * 100) : 0;
        return { type, attended: typeAttendances.length, total: typeTotal, pct: typePct, missing: typeMissing };
      });
  }, [allAttendances, availableSessionTypes, totalSessionsByType]);

  // KPI stat cards — only shown when a specific type is filtered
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

  const dateStr = now.toLocaleDateString("sr-Latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  // Are we in the "all types" overview mode?
  const isOverview = !sessionTypeFilter;
  const hasMultipleTypes = availableSessionTypes.size > 1;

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
            {/* Type filter bar — shown whenever multiple types exist */}
            {hasMultipleTypes && (
              <div className="flex justify-end">
                <TypeFilterBar
                  active={sessionTypeFilter}
                  available={availableSessionTypes}
                  onChange={setSessionTypeFilter}
                />
              </div>
            )}

            {/* ── OVERVIEW: per-type cards when no filter is active ── */}
            {isOverview && hasMultipleTypes && perTypeStats.length > 0 && (
              <>
                <div
                  className="border border-border bg-ink-200 px-4 py-2.5"
                  style={{ animation: "var(--animate-fade-in-up)", animationDelay: "180ms" }}
                >
                  <p className="font-mono text-[10px] tracking-widest uppercase text-txt-3">
                    Prisustvo po tipu nastave
                  </p>
                  <p className="text-xs text-txt-4 mt-0.5">
                    Svaki vid nastave se evidentira i prati nezavisno. Izaberite tip za detaljan pregled.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {perTypeStats.map(({ type, attended: a, total, pct: p, missing: m }, i) => (
                    <TypeAttendanceCard
                      key={type}
                      type={type}
                      attended={a}
                      total={total}
                      pct={p}
                      missing={m}
                      absenceThreshold={absenceThreshold}
                      onSelect={() => setSessionTypeFilter(type)}
                      delayMs={i * 80 + 200}
                    />
                  ))}
                </div>
              </>
            )}

            {/* ── OVERVIEW: single-type subject (no filter needed) ── */}
            {isOverview && !hasMultipleTypes && totalSessions > 0 && (
              <SingleTypeView
                sessionTypeFilter={null}
                attended={attended}
                pct={pct}
                missing={missing}
                totalSessions={totalSessions}
                absenceThreshold={absenceThreshold}
                remainingAbsences={remainingAbsences}
                meetsRequirement={meetsRequirement}
                statCards={statCards}
                doughnutData={doughnutData}
                barData={barData}
                allAttendances={allAttendances}
                filteredAttendances={filteredAttendances}
                attendanceByType={attendanceByType}
              />
            )}

            {/* ── FILTERED: single-type detail view ── */}
            {!isOverview && totalSessions > 0 && (
              <>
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

                <SingleTypeView
                  sessionTypeFilter={sessionTypeFilter}
                  attended={attended}
                  pct={pct}
                  missing={missing}
                  totalSessions={totalSessions}
                  absenceThreshold={absenceThreshold}
                  remainingAbsences={remainingAbsences}
                  meetsRequirement={meetsRequirement}
                  statCards={statCards}
                  doughnutData={doughnutData}
                  barData={barData}
                  allAttendances={allAttendances}
                  filteredAttendances={filteredAttendances}
                  attendanceByType={attendanceByType}
                />
              </>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}

// ─── Shared single-type detail layout ─────────────────────────────────────
interface SingleTypeViewProps {
  sessionTypeFilter: SessionType | null;
  attended: number;
  pct: number;
  missing: number;
  totalSessions: number;
  absenceThreshold: number;
  remainingAbsences: number;
  meetsRequirement: boolean;
  statCards: { label: string; value: string | number; sub: string; color: string }[];
  doughnutData: ReturnType<typeof buildChartData>["doughnut"];
  barData: ReturnType<typeof buildChartData>["bar"];
  allAttendances: import("../../models/attendance/Attendance").MyAttendance[];
  filteredAttendances: import("../../models/attendance/Attendance").MyAttendance[];
  attendanceByType: Record<string, { id: number; sessionNumber: number; recordedAt: string }[]>;
}

function SingleTypeView({
  sessionTypeFilter, attended, pct, missing, totalSessions,
  absenceThreshold, remainingAbsences, meetsRequirement,
  doughnutData, barData, allAttendances, filteredAttendances, attendanceByType,
}: SingleTypeViewProps) {
  return (
    <>
      {/* Two-column row: Prisustvo card + Heatmap */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Prisustvo card */}
        <div
          className="border border-border bg-ink-200"
          style={{ animation: "var(--animate-fade-in-up)", animationDelay: "320ms" }}
        >
          <div className="border-b border-border px-4 py-2.5 flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-widest uppercase text-txt-3">
              {sessionTypeFilter ?? "Ukupno prisustvo"}
            </span>
            {meetsRequirement ? (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-good/30 bg-good/10 text-good">
                <Check size={10} />Uslov ispunjen
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-warn/30 bg-warn/10 text-warn">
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
              <div className="w-full bg-ink-400 h-2 overflow-hidden">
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
                <span className="text-warn">{absenceThreshold} izost. (prag)</span>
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
                            className="w-7 h-7 font-mono text-[11px] flex items-center justify-center border border-good/30 bg-good/10 text-good cursor-default hover:border-good/60 transition-colors"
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
  );
}
