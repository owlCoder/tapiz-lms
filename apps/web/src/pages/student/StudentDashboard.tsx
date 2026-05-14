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
import { useStudentMe, useMyAttendance, useStudentSessions } from "../../hooks/useQueries";
import { Alert, Check, User } from "../../components/icons";
import { TypeBadge } from "../../components/sessions/TypeBadge";
import type { SessionType } from "../../constants/SessionTypes";
import { ALL_SESSION_TYPES } from "../../constants/SessionTypes";
import { StudentAttendanceHeatmap } from "../../components/attendance/AttendanceHeatmap";
import { SkeletonKpiCard } from "../../components/ui/skeleton/CardSkeletons";
import { Skeleton } from "../../components/ui/skeleton/Skeleton";
import { SelfEnrollmentPanel } from "../../components/subjects/SelfEnrollmentPanel";
import type { MyAttendance } from "../../models/attendance/Attendance";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

// ─── Per-type pre-computed data bag ───────────────────────────────────────────
interface PerTypeData {
  type: SessionType;
  attendances: MyAttendance[];
  totalSessions: number;
  attended: number;
  pct: number;
  missing: number;
  remainingAbsences: number;
  meetsRequirement: boolean;
  streak: number;
  doughnutData: ReturnType<typeof buildChartData>["doughnut"];
  barData: ReturnType<typeof buildChartData>["bar"];
}

// ─── Per-type section ─────────────────────────────────────────────────────────
interface SessionTypeSectionProps {
  data: PerTypeData;
  absenceThreshold: number;
  sectionIndex: number;
}

function SessionTypeSection({ data, absenceThreshold, sectionIndex }: SessionTypeSectionProps) {
  const {
    type, attendances, totalSessions, attended, pct, missing,
    remainingAbsences, meetsRequirement, streak, doughnutData, barData,
  } = data;

  const baseDelay = sectionIndex * 120;

  const dotEntries = useMemo(() =>
    [...attendances]
      .sort((a, b) => a.session.sessionNumber - b.session.sessionNumber)
      .map(a => ({ id: a.id, sessionNumber: a.session.sessionNumber, recordedAt: a.recordedAt })),
    [attendances],
  );

  const statCards = [
    { label: "Stopa prisustva", value: `${pct}%`,  sub: `${attended}/${totalSessions} termina`, color: "text-primary-400" },
    { label: "Prisutan",        value: attended,    sub: "termina",                              color: "text-good" },
    { label: "Izostao",         value: missing,     sub: "termina",                              color: "text-warn" },
    { label: "Streak",          value: streak,      sub: "uzastopnih",                           color: "text-signal-400" },
  ];

  const ThresholdBadge = () => meetsRequirement ? (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-good/30 bg-good/10 text-good shrink-0">
      <Check size={10} />Uslov ispunjen
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-warn/30 bg-warn/10 text-warn shrink-0">
      <Alert size={10} />{remainingAbsences > 0 ? `Još ${remainingAbsences} dozvoljenih` : "Prekoračen prag!"}
    </span>
  );

  return (
    <div className="space-y-4">
      {/* Section header band */}
      <div
        className="border border-border bg-ink-200 px-4 py-2.5 flex items-center justify-between gap-3"
        style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${baseDelay}ms` }}
      >
        <div className="flex items-center gap-3">
          <TypeBadge type={type} />
          <span className="font-mono text-[10px] tracking-widest uppercase text-txt-4">
            {attended}/{totalSessions} termina
          </span>
        </div>
        <ThresholdBadge />
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statCards.map((k, i) => (
          <div
            key={k.label}
            className="border border-border bg-ink-200 text-center py-5 hover:border-border-hi hover:bg-ink-300 transition-colors"
            style={{ animation: "var(--animate-count-up)", animationDelay: `${baseDelay + i * 60 + 60}ms` }}
          >
            <p className={`text-2xl font-bold font-mono ${k.color}`}>{k.value}</p>
            <p className="font-mono text-[10px] mt-1.5 uppercase tracking-widest text-txt-3">{k.label}</p>
            <p className="text-xs mt-0.5 text-txt-4">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* 2-col row: RadialProgress card + Heatmap */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Prisustvo card */}
        <div
          className="border border-border bg-ink-200"
          style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${baseDelay + 180}ms` }}
        >
          <div className="border-b border-border px-4 py-2.5 flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-widest uppercase text-txt-3">Prisustvo</span>
            <ThresholdBadge />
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
          style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${baseDelay + 220}ms` }}
        >
          <div className="border-b border-border px-4 py-2.5">
            <span className="font-mono text-[10px] tracking-widest uppercase text-txt-3">Aktivnost po danu</span>
          </div>
          <div className="p-4">
            <StudentAttendanceHeatmap
              attendances={attendances}
              totalSessions={totalSessions}
              sessionTypeFilter={type}
            />
          </div>
        </div>
      </div>

      {/* 3-col row: Bar chart + Doughnut + Dot grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Bar chart */}
        <div
          className="border border-border bg-ink-200"
          style={{ animation: "var(--animate-slide-in-left)", animationDelay: `${baseDelay + 260}ms` }}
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
          style={{ animation: "var(--animate-fade-in)", animationDelay: `${baseDelay + 260}ms` }}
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

        {/* Dot grid */}
        <div
          className="border border-border bg-ink-200"
          style={{ animation: "var(--animate-slide-in-right)", animationDelay: `${baseDelay + 260}ms` }}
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
            {dotEntries.length === 0 ? (
              <p className="text-sm text-center py-4 text-txt-4">
                Nemate evidentiranih prisustva za ovaj tip nastave.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1">
                {dotEntries.map(e => (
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main dashboard ────────────────────────────────────────────────────────────
export default function StudentDashboard() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [now] = useState(new Date());

  const { data: profile } = useStudentMe();
  const { data: attendanceData, isLoading: loading } = useMyAttendance(subjectId);
  const { data: allSessions = [] } = useStudentSessions(subjectId);

  const allAttendances = attendanceData?.attendances ?? [];

  const availableSessionTypes = useMemo(
    () => new Set(allSessions.map(s => s.sessionType as SessionType)),
    [allSessions],
  );

  const totalSessionsByType = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of allSessions) map[s.sessionType] = (map[s.sessionType] ?? 0) + 1;
    return map;
  }, [allSessions]);

  const absenceThreshold = selectedSubject?.absenceThreshold ?? 5;

  const p700 = useMemo(() => getPrimaryColor(700), []);

  const perTypeDataList = useMemo<PerTypeData[]>(() =>
    ALL_SESSION_TYPES
      .filter(type => availableSessionTypes.has(type))
      .map(type => {
        const attendances = allAttendances.filter(a => a.session.sessionType === type);
        const totalSessions = totalSessionsByType[type] ?? 0;
        const { attended, pct, missing, remainingAbsences, meetsRequirement, streak } =
          computeStats(attendances, totalSessions, selectedSubject, type);
        const { doughnut: doughnutData, bar: barData } =
          buildChartData(attendances, totalSessions, p700);
        return { type, attendances, totalSessions, attended, pct, missing,
                 remainingAbsences, meetsRequirement, streak, doughnutData, barData };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allAttendances, availableSessionTypes, totalSessionsByType, selectedSubject, p700],
  );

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
            <SubjectSelector
              value={subjectId}
              onChange={setSubjectId}
              onSubjectChange={setSelectedSubject}
              role="student"
              className="w-full"
            />
          </div>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-8" style={{ animation: "var(--animate-fade-in-up)" }}>
            {[0, 1].map(s => (
              <div key={s} className="space-y-4">
                {/* Header band skeleton */}
                <div className="border border-border bg-ink-200 px-4 py-2.5 flex items-center justify-between">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-4 w-24" />
                </div>
                {/* KPI row skeleton */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[0, 1, 2, 3].map(i => <SkeletonKpiCard key={i} delay={i * 60} />)}
                </div>
                {/* Chart row skeleton */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="border border-border bg-ink-200 flex flex-col sm:flex-row gap-6 items-center py-8 px-6">
                    <Skeleton className="h-28 w-28 rounded-full shrink-0" />
                    <div className="flex-1 space-y-2 w-full">
                      <Skeleton className="h-3 w-3/4" />
                      <Skeleton className="h-2 w-full" />
                      <Skeleton className="h-2 w-1/2" />
                    </div>
                  </div>
                  <div className="border border-border bg-ink-200 p-5">
                    <Skeleton className="h-4 w-32 mb-4" />
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className="skeleton w-7 h-7 rounded-md" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Per-type sections */}
        {!loading && subjectId && (
          <>
            {perTypeDataList.length === 0 && (
              <div className="border border-border bg-ink-200 px-4 py-8 text-center">
                <p className="font-mono text-[11px] text-txt-4 uppercase tracking-widest">
                  Nema termina za ovaj predmet.
                </p>
              </div>
            )}

            {perTypeDataList.map((typeData, i) => (
              <div key={typeData.type}>
                {i > 0 && <hr className="border-border my-2" />}
                <SessionTypeSection
                  data={typeData}
                  absenceThreshold={absenceThreshold}
                  sectionIndex={i}
                />
              </div>
            ))}
          </>
        )}
      </div>
    </Layout>
  );
}
