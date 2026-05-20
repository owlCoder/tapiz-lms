import { useNamespace } from '../../i18n/useNamespace';
import { useMemo, useState, useCallback } from "react";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Title, Tooltip, Legend, ArcElement,
} from "chart.js";
import { SubjectSelector } from "../../shared/components/ui/forms/SubjectSelector";
import Layout from "../../shared/components/layout/UILayout";
import { getPrimaryColor, buildChartData, computeStats } from "../../utils/attendance";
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
import { SectionHeader } from "./dashboard/SectionHeader";
import { SectionBlock } from "./dashboard/SectionBlock";
import { SessionTypePanel } from "./dashboard/SessionTypePanel";
import type { PerTypeData } from "./dashboard/SessionTypePanel";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

function pad(n: number) { return String(n).padStart(2, "0"); }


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

  const handleSubjectChange = useCallback((id: number) => {
    setSubjectId(id);
    setActiveTab(null);
  }, []);

  const dayName = t(`greetings.days.${now.getDay()}`);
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
              {now.getHours() >= 6 && now.getHours() < 12 ? t("greetings.morning") : now.getHours() < 20 ? t("greetings.afternoon") : t("greetings.evening")},{" "}
              <span className="text-primary-300 relative inline-block px-0.5 isolate">
                {profile?.firstName ?? "studente"}
                <span className="absolute left-0 right-0 -bottom-1 h-1.5 bg-signal-400 -z-10" />
              </span>
              <span className="text-signal-400">.</span>
            </h1>
          </div>
          <div className="border border-border bg-ink-200 self-end flex">
            <div className="p-3.5 px-4 border-r border-border flex-1 flex flex-col">
              <div className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{t("student.blocks.enrollment")}</div>
              <div className="font-mono font-semibold text-[22px] mt-1.5 leading-none text-primary-300">
                {enrolledSubjects.length}
              </div>
            </div>
            <div className="p-3.5 px-4 border-r border-border flex-1 flex flex-col">
              <div className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{t("student.blocks.attendance")}</div>
              <div className="font-mono font-semibold text-[22px] mt-1.5 leading-none text-primary-300">
                {overallAttendancePct !== null ? `${overallAttendancePct}%` : "—"}
              </div>
              {subjectId && (
                <div className="font-mono text-[9px] text-txt-4 mt-0.5">{t("student.blocks.forSubject")}</div>
              )}
            </div>
          </div>
        </section>

        <div className="py-7 flex flex-col gap-7">

          {/* 00 · Upis na predmete */}
          <section>
            <SectionHeader number="00" title={t("student.sections.enrollment")} />
            <SelfEnrollmentPanel />
          </section>

          {/* 01 · Predmet */}
          <section>
            <SectionHeader number="01" title={t("student.sections.subject")} />
            <SectionBlock icon={<Book size={16} />} title={t("student.blocks.subjectSelection")}>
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
              <SectionHeader number="02" title={t("student.sections.announcements")} />
              <SectionBlock icon={<Clipboard size={16} />} title={t("student.blocks.announcements")} delay={80}>
                <div className="p-4.5">
                  <PostList subjectId={subjectId} isAssistant={false} />
                </div>
              </SectionBlock>
            </section>
          )}

          {/* 03 · Materijali */}
          {subjectId && (
            <section>
              <SectionHeader number="03" title={t("student.sections.materials")} />
              <SectionBlock icon={<Layers size={16} />} title={t("student.blocks.materials")} delay={100}>
                <div className="p-4.5">
                  <StudentMaterialView subjectId={subjectId} />
                </div>
              </SectionBlock>
            </section>
          )}

          {/* 04 · Kvizovi */}
          {subjectId && (
            <section>
              <SectionHeader number="04" title={t("student.sections.quizzes")} />
              <SectionBlock icon={<CheckSquare size={16} />} title={t("student.blocks.quizzes")} delay={110}>
                <div className="p-4.5">
                  <StudentQuizView subjectId={subjectId} />
                </div>
              </SectionBlock>
            </section>
          )}

          {/* 05 · Praktične aktivnosti */}
          {subjectId && (
            <section>
              <SectionHeader number="05" title={t("student.sections.practical")} />
              <SectionBlock icon={<FileUpload size={16} />} title={t("student.blocks.practical")} delay={120}>
                <div className="p-4.5">
                  <StudentPracticalView subjectId={subjectId} />
                </div>
              </SectionBlock>
            </section>
          )}

          {/* 06 · Prisustvo po tipu nastave */}
          {!loading && subjectId && (
            <section>
              <SectionHeader number="06" title={t("student.sections.attendanceByType")} />
              {perTypeDataList.length === 0 ? (
                <div className="border border-border bg-ink-200 px-4 py-8 text-center">
                  <p className="font-mono text-[11px] text-txt-4 tracking-widest">
                    {t("student.attendance.noSessions")}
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
            <SectionHeader number="07" title={t("student.sections.about")} />
            <AppInfoCard />
          </section>

        </div>
      </div>
    </Layout>
  );
}
