import { useNamespace } from '../../i18n/useNamespace';
// pages/student/StudentDashboard.tsx
import React, { useMemo, useState } from "react";
import { Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Title, Tooltip, Legend, ArcElement,
} from "chart.js";
import { SubjectSelector } from "../../shared/components/ui/forms/SubjectSelector";
import Layout from "../../shared/components/layout/UILayout";
import { RadialProgress } from "../../features/attendance/components/attendance/RadialProgress";
import { getPrimaryColor, buildChartData, computeStats } from "../../utils/attendance";
import { getCssVar } from "../../utils/theme";
import { Subject } from "../../shared/models/Subject";
import { useMyAttendance } from "../../features/attendance/hooks/useAttendanceQueries";
import { useStudentSessions } from "../../features/attendance/hooks/useSessionQueries";
import { useStudentMe } from "../../features/students/hooks/useStudentQueries";
import { useEnrolledSubjects } from "../../features/subjects/hooks/useSubjectQueries";
import { Alert, Check, Clipboard, Layers, CheckSquare, Book, FileUpload } from "../../shared/components/icons";
import { AppInfoCard } from "../../features/dashboard/components/AppInfoCard";
import { TypeBadge } from "../../features/attendance/components/sessions/TypeBadge";
import type { SessionType } from "../../constants/SessionTypes";
import { ALL_SESSION_TYPES } from "../../constants/SessionTypes";
import { SkeletonKpiCard } from "../../shared/components/ui/skeleton/CardSkeletons";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { SelfEnrollmentPanel } from "../../features/subjects/components/SelfEnrollmentPanel";
import { PostList } from "../../features/posts/components/PostList";
import { StudentMaterialView } from "../../features/materials/components/StudentMaterialView";
import { StudentQuizView } from "../../features/knowledge/components/theoretical/StudentQuizView";
import { StudentPracticalView } from "../../features/knowledge/components/practical/StudentPracticalView";
import type { MyAttendance } from "../../shared/models/Attendance";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

const DAY_SR = ["NED", "PON", "UTO", "SRE", "ČET", "PET", "SUB"];

function pad(n: number) { return String(n).padStart(2, "0"); }

function SectionHeader({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-baseline gap-3 mb-3 px-0.5">
      <span className="font-mono text-[11px] tracking-[.14em] text-signal-400">{number}</span>
      <span className="font-mono text-[11px] tracking-[.2em] text-txt-2 font-medium">{title}</span>
    </div>
  );
}

// --- Per-type pre-computed data bag -------------------------------------------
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
}

// --- Threshold badge ----------------------------------------------------------
interface ThresholdBadgeProps { meetsRequirement: boolean; remainingAbsences: number; }

function ThresholdBadge({ meetsRequirement, remainingAbsences }: ThresholdBadgeProps) {
  const { t } = useNamespace('dashboard');
  return meetsRequirement ? (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-good/30 bg-good/10 text-good shrink-0">
      <Check size={10} />{t("dashboard.student.kpi.requirementMet")}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 border border-warn/30 bg-warn/10 text-warn shrink-0">
      <Alert size={10} />{remainingAbsences > 0 ? t("dashboard.student.kpi.remainingAbsences", { count: remainingAbsences }) : t("dashboard.student.kpi.thresholdExceeded")}
    </span>
  );
}

// --- Tab panel content for a single session type ------------------------------
interface SessionTypePanelProps {
  data: PerTypeData;
  absenceThreshold: number;
}

function SessionTypePanel({ data, absenceThreshold }: SessionTypePanelProps) {
  const { t } = useNamespace('dashboard');
  const {
    attendances, totalSessions, attended, pct, missing,
    remainingAbsences, meetsRequirement, streak, doughnutData,
  } = data;

  const dotEntries = useMemo(() =>
    [...attendances]
      .sort((a, b) => a.session.sessionNumber - b.session.sessionNumber)
      .map(a => ({ id: a.id, sessionNumber: a.session.sessionNumber, recordedAt: a.recordedAt })),
    [attendances],
  );

  const statCards = [
    { label: t("dashboard.student.kpi.attendanceRate"), value: `${pct}%`,  sub: `${attended}/${totalSessions} ${t("dashboard.student.kpi.sessions")}`, color: "text-primary-400" },
    { label: t("dashboard.student.kpi.present"),        value: attended,    sub: t("dashboard.student.kpi.sessions"),                              color: "text-good" },
    { label: t("dashboard.student.kpi.absent"),         value: missing,     sub: t("dashboard.student.kpi.sessions"),                              color: "text-warn" },
    { label: t("dashboard.student.kpi.streak"),         value: streak,      sub: t("dashboard.student.kpi.consecutive"),                           color: "text-signal-400" },
  ];

  return (
    <div className="space-y-4 pt-4">
      {/* KPI row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statCards.map((k, i) => (
          <div
            key={k.label}
            className="border border-border bg-ink-200 text-center py-5 hover:border-border-hi hover:bg-ink-300 transition-colors"
            style={{ animation: "var(--animate-count-up)", animationDelay: `${i * 60}ms` }}
          >
            <p className={`text-2xl font-bold font-mono ${k.color}`}>{k.value}</p>
            <p className="font-mono text-[10px] mt-1.5 tracking-widest text-txt-3">{k.label}</p>
            <p className="text-xs mt-0.5 text-txt-4">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* 2-col row: Prisustvo card + Doughnut */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Prisustvo card */}
        <div
          className="border border-border bg-ink-200"
          style={{ animation: "var(--animate-fade-in-up)", animationDelay: "60ms" }}
        >
          <div className="border-b border-border px-4 py-2.5 flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-widest text-txt-3">{t("dashboard.student.attendance.attendanceCard")}</span>
            <ThresholdBadge meetsRequirement={meetsRequirement} remainingAbsences={remainingAbsences} />
          </div>
          <div className="p-5 flex flex-col sm:flex-row items-center gap-6">
            <div className="relative shrink-0">
              <RadialProgress pct={pct} size={120} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold font-mono text-txt-1">{pct}%</span>
                <span className="font-mono text-[10px] text-txt-4">{t("dashboard.student.attendance.attendanceCard")}</span>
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
                <span>{t("dashboard.student.attendance.absent0")}</span>
                <span className="text-warn">{t("dashboard.student.attendance.threshold", { count: absenceThreshold })}</span>
                <span>{totalSessions} {t("dashboard.student.kpi.sessions")}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Doughnut chart */}
        <div
          className="border border-border bg-ink-200 flex flex-col"
          style={{ animation: "var(--animate-fade-in)", animationDelay: "100ms" }}
        >
          <div className="border-b border-border px-4 py-2.5">
            <span className="font-mono text-[10px] tracking-widest text-txt-3">{t("dashboard.student.attendance.presentAbsent")}</span>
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
      </div>

      {/* Dot grid */}
      <div
        className="border border-border bg-ink-200"
        style={{ animation: "var(--animate-fade-in-up)", animationDelay: "140ms" }}
      >
        <div className="border-b border-border px-4 py-2.5 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-widest text-txt-3">{t("dashboard.student.attendance.recordedSessions")}</span>
          {attended > 0 && (
            <span className="font-mono text-[10px] text-primary-400 border border-primary-400/30 px-1.5 py-0.5">
              {attended}
            </span>
          )}
        </div>
        <div className="p-4">
          {dotEntries.length === 0 ? (
            <p className="text-sm text-center py-4 text-txt-4">
              {t("dashboard.student.attendance.noAttendance")}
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
  );
}

// --- Section block wrapper ----------------------------------------------------
function SectionBlock({ icon, title, children, delay = 0 }: {
  icon: React.ReactNode; title: string; children: React.ReactNode; delay?: number;
}) {
  return (
    <div
      className="border border-border bg-ink-200"
      style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${delay}ms` }}
    >
      <div className="border-b border-border px-4.5 py-3.5 flex items-center gap-2.5">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
          {icon}
        </div>
        <span className="font-mono text-[11px] tracking-[.16em] text-txt-2 font-medium">{title}</span>
      </div>
      {children}
    </div>
  );
}

// --- Main dashboard ------------------------------------------------------------
export default function StudentDashboard() {
  const { t } = useNamespace('dashboard');
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [activeTab, setActiveTab] = useState<SessionType | null>(null);
  const now = useMemo(() => new Date(), []);

  const { data: profile } = useStudentMe();
  const { data: attendanceData, isLoading: loading } = useMyAttendance(subjectId);
  const { data: allSessions = [] } = useStudentSessions(subjectId);
  const { data: enrolledSubjects = [] } = useEnrolledSubjects();

  const allAttendances = useMemo(() => attendanceData?.attendances ?? [], [attendanceData]);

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
        const { doughnut: doughnutData } = buildChartData(attendances, totalSessions, p700);
        return { type, attendances, totalSessions, attended, pct, missing,
                 remainingAbsences, meetsRequirement, streak, doughnutData };
      }),
    [allAttendances, availableSessionTypes, totalSessionsByType, selectedSubject, p700],
  );

  const overallAttendancePct = useMemo(() => {
    const totalAttended = perTypeDataList.reduce((s, d) => s + d.attended, 0);
    const totalSessions = perTypeDataList.reduce((s, d) => s + d.totalSessions, 0);
    if (totalSessions === 0) return null;
    return Math.round((totalAttended / totalSessions) * 100);
  }, [perTypeDataList]);

  // Reset active tab when subject changes, or auto-select first available
  const resolvedTab = useMemo(() => {
    if (perTypeDataList.length === 0) return null;
    if (activeTab && availableSessionTypes.has(activeTab)) return activeTab;
    return perTypeDataList[0].type;
  }, [perTypeDataList, activeTab, availableSessionTypes]);

  const activeData = perTypeDataList.find(d => d.type === resolvedTab) ?? null;

  const handleSubjectChange = (id: number) => {
    setSubjectId(id);
    setActiveTab(null);
  };

  const dayName = DAY_SR[now.getDay()];
  const dateStr = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;

  return (
    <Layout wide>
      <div className="flex flex-col gap-0">

        {/* Hero — identičan kao assistant dashboard */}
        <section className="grid gap-7 pb-7 pt-2 border-b border-border grid-cols-1 lg:grid-cols-2">
          <div>
            <div className="font-mono text-[10.5px] tracking-[.18em] text-txt-3 flex items-center gap-3 mb-3.5">
              <span className="w-2 h-2 bg-signal-400 tz-pulse shrink-0" />
              <span>{dayName} · {dateStr} · {pad(now.getHours())}:{pad(now.getMinutes())}</span>
            </div>
            <h1 className="font-display font-semibold leading-[1.02] tracking-tight"
              style={{ fontSize: "clamp(32px, 5vw, 56px)" }}>
              {now.getHours() >= 6 && now.getHours() < 12 ? t("dashboard.greetings.morning") : now.getHours() < 20 ? t("dashboard.greetings.afternoon") : t("dashboard.greetings.evening")},{" "}
              <span className="text-primary-300 relative inline-block px-0.5 isolate">
                {profile?.firstName ?? "studente"}
                <span className="absolute left-0 right-0 -bottom-1 h-1.5 bg-signal-400 -z-10" />
              </span>
              <span className="text-signal-400">.</span>
            </h1>
          </div>
          <div className="border border-border bg-ink-200 self-end flex">
            <div className="p-3.5 px-4 border-r border-border flex-1 flex flex-col">
              <div className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{t("dashboard.student.blocks.enrollment")}</div>
              <div className="font-mono font-semibold text-[22px] mt-1.5 leading-none text-primary-300">
                {enrolledSubjects.length}
              </div>
            </div>
            <div className="p-3.5 px-4 border-r border-border flex-1 flex flex-col">
              <div className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{t("dashboard.student.blocks.attendance")}</div>
              <div className="font-mono font-semibold text-[22px] mt-1.5 leading-none text-primary-300">
                {overallAttendancePct !== null ? `${overallAttendancePct}%` : "—"}
              </div>
              {subjectId && (
                <div className="font-mono text-[9px] text-txt-4 mt-0.5">{t("dashboard.student.blocks.forSubject")}</div>
              )}
            </div>
          </div>
        </section>

        <div className="py-7 flex flex-col gap-7">

          {/* 00 · Upis na predmete */}
          <section>
            <SectionHeader number="00" title={t("dashboard.student.sections.enrollment")} />
            <SelfEnrollmentPanel />
          </section>

          {/* 01 · Predmet */}
          <section>
            <SectionHeader number="01" title={t("dashboard.student.sections.subject")} />
            <SectionBlock icon={<Book size={16} />} title={t("dashboard.student.blocks.subjectSelection")}>
              <div className="px-4.5 py-3.5">
                <SubjectSelector
                  value={subjectId}
                  onChange={handleSubjectChange}
                  onSubjectChange={setSelectedSubject}
                  role="student"
                  className="w-full"
                />
              </div>
            </SectionBlock>
          </section>

          {/* Loading skeleton */}
          {loading && (
            <div className="space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
              <div className="border border-border bg-ink-200 px-4 py-2.5 flex gap-2">
                <Skeleton className="h-7 w-28" />
                <Skeleton className="h-7 w-28" />
                <Skeleton className="h-7 w-28" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[0, 1, 2, 3].map(i => <SkeletonKpiCard key={i} delay={i * 60} />)}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-border bg-ink-200 flex flex-col sm:flex-row gap-6 items-center py-8 px-6">
                  <Skeleton className="h-28 w-28 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2 w-full">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-2 w-full" />
                    <Skeleton className="h-2 w-1/2" />
                  </div>
                </div>
                <div className="border border-border bg-ink-200 p-5 flex items-center justify-center">
                  <Skeleton className="h-36 w-36 rounded-full" />
                </div>
              </div>
            </div>
          )}

          {/* 02 · Objave */}
          {subjectId && (
            <section>
              <SectionHeader number="02" title={t("dashboard.student.sections.announcements")} />
              <SectionBlock icon={<Clipboard size={16} />} title={t("dashboard.student.blocks.announcements")} delay={80}>
                <div className="p-4.5">
                  <PostList subjectId={subjectId} isAssistant={false} />
                </div>
              </SectionBlock>
            </section>
          )}

          {/* 03 · Materijali */}
          {subjectId && (
            <section>
              <SectionHeader number="03" title={t("dashboard.student.sections.materials")} />
              <SectionBlock icon={<Layers size={16} />} title={t("dashboard.student.blocks.materials")} delay={100}>
                <div className="p-4.5">
                  <StudentMaterialView subjectId={subjectId} />
                </div>
              </SectionBlock>
            </section>
          )}

          {/* 04 · Kvizovi */}
          {subjectId && (
            <section>
              <SectionHeader number="04" title={t("dashboard.student.sections.quizzes")} />
              <SectionBlock icon={<CheckSquare size={16} />} title={t("dashboard.student.blocks.quizzes")} delay={110}>
                <div className="p-4.5">
                  <StudentQuizView subjectId={subjectId} />
                </div>
              </SectionBlock>
            </section>
          )}

          {/* 05 · Praktične aktivnosti */}
          {subjectId && (
            <section>
              <SectionHeader number="05" title={t("dashboard.student.sections.practical")} />
              <SectionBlock icon={<FileUpload size={16} />} title={t("dashboard.student.blocks.practical")} delay={120}>
                <div className="p-4.5">
                  <StudentPracticalView subjectId={subjectId} />
                </div>
              </SectionBlock>
            </section>
          )}

          {/* 06 · Prisustvo po tipu nastave */}
          {!loading && subjectId && (
            <section>
              <SectionHeader number="06" title={t("dashboard.student.sections.attendanceByType")} />
              {perTypeDataList.length === 0 ? (
                <div className="border border-border bg-ink-200 px-4 py-8 text-center">
                  <p className="font-mono text-[11px] text-txt-4 tracking-widest">
                    {t("dashboard.student.attendance.noSessions")}
                  </p>
                </div>
              ) : (
                <div
                  className="border border-border bg-ink-200"
                  style={{ animation: "var(--animate-fade-in-up)", animationDelay: "130ms" }}
                >
                  <div className="border-b border-border grid grid-cols-2 sm:flex">
                    {perTypeDataList.map((d, i) => {
                      const isActive = d.type === resolvedTab;
                      const hasWarning = !d.meetsRequirement;
                      const isOddLast = perTypeDataList.length % 2 !== 0 && i === perTypeDataList.length - 1;
                      return (
                        <button
                          key={d.type}
                          onClick={() => setActiveTab(d.type)}
                          className={`
                            flex items-center gap-2 px-3 py-3 font-mono text-[11px] tracking-wide
                            border-b-2 transition-colors sm:shrink-0 sm:whitespace-nowrap
                            ${isOddLast ? "col-span-2 sm:col-span-1" : ""}
                            ${isActive
                              ? "border-primary-400 text-txt-1 bg-ink-300"
                              : "border-transparent text-txt-3 hover:text-txt-2 hover:bg-ink-300"
                            }
                          `}
                        >
                          <TypeBadge type={d.type} />
                          <span className="text-txt-4 font-mono text-[10px] ml-auto shrink-0">{d.attended}/{d.totalSessions}</span>
                          {hasWarning
                            ? <Alert size={11} className="text-warn shrink-0" />
                            : <Check size={11} className="text-good shrink-0" />
                          }
                        </button>
                      );
                    })}
                  </div>
                  <div className="px-4.5 pb-4.5">
                    {activeData && (
                      <SessionTypePanel
                        key={activeData.type}
                        data={activeData}
                        absenceThreshold={absenceThreshold}
                      />
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 07 · O aplikaciji */}
          <section>
            <SectionHeader number="07" title={t("dashboard.student.sections.about")} />
            <AppInfoCard />
          </section>

        </div>
      </div>
    </Layout>
  );
}
