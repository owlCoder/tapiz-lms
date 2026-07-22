// Komparacija između dva predmeta - prisustvo, at-risk studenti, trendovi.
import { useState, useMemo } from "react";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useAttendanceStats, useAttendanceMatrix } from "../../../features/attendance";
import { useMySubjects } from "../../../features/subjects";
import { Compare, BarChart, Info, Activity } from "@tapizlabs/ui";
import { calcAvgAttendance, calcAtRiskCount } from "../../../utils/comparisonHelpers";
import { SubjectPicker, SubjectSummaryCard, TrendCompareChart, DistCompareChart, AtRiskList, DirectComparison } from "../../../features/analytics";
import type { Subject } from "../../../shared/models/Subject";
import { SkeletonSubjectComparationPage } from "../../../shared/components/ui/skeleton/SubjectCompareSkeleton";
import { PlanGate } from "../../../features/plan/PlanGate";
import { useNamespace } from "../../../i18n/useNamespace";

export default function SubjectComparisonPage() {
  const { t } = useNamespace('analytics');
  const { data: subjects = [] } = useMySubjects();

  const [subjectA, setSubjectA] = useState<Subject | null>(null);
  const [subjectB, setSubjectB] = useState<Subject | null>(null);

  const { data: statsA, isLoading: loadingA } = useAttendanceStats(subjectA?.id ?? null);
  const { data: statsB, isLoading: loadingB } = useAttendanceStats(subjectB?.id ?? null);
  const { data: matrixA } = useAttendanceMatrix(subjectA?.id ?? null);
  const { data: matrixB } = useAttendanceMatrix(subjectB?.id ?? null);

  const loading = loadingA || loadingB;
  const ready = !!statsA && !!statsB && !!subjectA && !!subjectB;

  const kpiData = useMemo(() => {
    if (!statsA || !statsB || !subjectA || !subjectB) return null;

    const totalAttendancesA = statsA.totalAttendances;
    const totalAttendancesB = statsB.totalAttendances;
    const possibleTotalA = statsA.totalSessions * statsA.perStudent.length;
    const possibleTotalB = statsB.totalSessions * statsB.perStudent.length;
    const totalAbsencesA = possibleTotalA - totalAttendancesA;
    const totalAbsencesB = possibleTotalB - totalAttendancesB;
    const avgAbsencesA = statsA.perStudent.length > 0 ? Math.round(totalAbsencesA / statsA.perStudent.length) : 0;
    const avgAbsencesB = statsB.perStudent.length > 0 ? Math.round(totalAbsencesB / statsB.perStudent.length) : 0;

    return {
      avgA: calcAvgAttendance(statsA),
      avgB: calcAvgAttendance(statsB),
      enrolledA: statsA.perStudent.length,
      enrolledB: statsB.perStudent.length,
      sessionsA: statsA.totalSessions,
      sessionsB: statsB.totalSessions,
      atRiskA: calcAtRiskCount(statsA, subjectA.absenceThreshold),
      atRiskB: calcAtRiskCount(statsB, subjectB.absenceThreshold),
      threshA: subjectA.absenceThreshold,
      threshB: subjectB.absenceThreshold,
      totalAttendancesA,
      totalAttendancesB,
      totalAbsencesA: avgAbsencesA,
      totalAbsencesB: avgAbsencesB,
    } as const;
  }, [statsA, statsB, subjectA, subjectB]);

  const renderComparison = () => {
    if (!subjectA || !subjectB) return null;
    if (loading) return <SkeletonSubjectComparationPage />;
    if (!ready || !kpiData) return null;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SubjectSummaryCard subject={subjectA} stats={statsA!} colorTheme="primary" />
          <SubjectSummaryCard subject={subjectB} stats={statsB!} colorTheme="amber" />
        </div>

        {kpiData && (
          <DirectComparison
            {...kpiData}
            nameA={subjectA.name}
            nameB={subjectB.name}
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {matrixA && matrixB && (
            <div className="flex flex-col rounded-2xl border border-border/55 bg-ink-200/72 p-5 shadow-[0_16px_42px_rgba(0,0,0,0.06)]">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300">
                  <BarChart size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-txt-1">{t("comparePage.distTitle")}</h3>
                  <p className="text-xs text-txt-4">{t("comparePage.distSubtitle")}</p>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-center">
                <DistCompareChart matrixA={matrixA} matrixB={matrixB} nameA={subjectA.name} nameB={subjectB.name} />
              </div>
            </div>
          )}

          {statsA && statsB && (
            <div className="flex flex-col rounded-2xl border border-border/55 bg-ink-200/72 p-5 shadow-[0_16px_42px_rgba(0,0,0,0.06)]">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300">
                  <Activity size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-txt-1">{t("comparePage.trendTitle")}</h3>
                  <p className="text-xs text-txt-4">{t("comparePage.trendSubtitle")}</p>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-center">
                <TrendCompareChart statsA={statsA} statsB={statsB} nameA={subjectA.name} nameB={subjectB.name} />
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-border/55 bg-ink-200/72 p-5 shadow-[0_16px_42px_rgba(0,0,0,0.05)]">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300">
                <Info size={16} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-txt-1">{subjectA.name}</h3>
                <p className="text-xs text-txt-4">{t("comparePage.atRiskSubtitle")}</p>
              </div>
            </div>
            <AtRiskList stats={statsA!} threshold={kpiData.threshA} colorTheme="primary" />
          </div>
          <div className="rounded-2xl border border-border/55 bg-ink-200/72 p-5 shadow-[0_16px_42px_rgba(0,0,0,0.05)]">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-signal-400/22 bg-signal-400/8 text-signal-400">
                <Info size={16} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-txt-1">{subjectB.name}</h3>
                <p className="text-xs text-txt-4">{t("comparePage.atRiskSubtitle")}</p>
              </div>
            </div>
            <AtRiskList stats={statsB!} threshold={kpiData.threshB} colorTheme="amber" />
          </div>
        </div>
      </div>
    );
  };

  return (
      <PlanGate feature="analytics">
      <div className="space-y-5 animate-fade-in-up">
        <PageHeader
          icon={<Compare size={18} />}
          title={t("comparePage.title")}
          subtitle={t("comparePage.subtitle")}
          aside={(
            <div className="grid gap-3 sm:grid-cols-2">
              <SubjectPicker
                label={t("compare.subjectA")}
                value={subjectA?.id ?? null}
                onChange={(_, subject) => setSubjectA(subject)}
                subjects={subjects}
                exclude={subjectB?.id}
                colorClass="text-primary-300"
              />
              <SubjectPicker
                label={t("compare.subjectB")}
                value={subjectB?.id ?? null}
                onChange={(_, subject) => setSubjectB(subject)}
                subjects={subjects}
                exclude={subjectA?.id}
                colorClass="text-signal-400"
              />
            </div>
          )}
        />

        {subjectA && subjectB && ready && kpiData && (
          <div className="relative overflow-hidden rounded-2xl border border-primary-300/18 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-primary-300)_7%,var(--color-ink-200)),var(--color-ink-200))] p-5">
            <div aria-hidden className="absolute -right-8 -top-8 size-28 rotate-12 rounded-3xl border-2 border-primary-300/7" />
            <div className="relative flex gap-3">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300">
                <Info size={16} />
              </div>
              <div className="flex-1">
                <p className="mb-2 text-sm font-semibold text-txt-1">{t("comparePage.conclusionTitle")}</p>
                <p className="text-sm leading-relaxed text-txt-2">
                  {kpiData.avgA > kpiData.avgB ? (
                    <><span className="font-semibold text-primary-300">{subjectA.name}</span> {t("comparePage.avgBetterA", { name: subjectA.name, a: kpiData.avgA, b: kpiData.avgB })}</>
                  ) : kpiData.avgA < kpiData.avgB ? (
                    <><span className="font-semibold text-signal-400">{subjectB.name}</span> {t("comparePage.avgBetterB", { name: subjectB.name, b: kpiData.avgB, a: kpiData.avgA })}</>
                  ) : (
                    t("comparePage.avgEqual")
                  )}{" "}
                  {kpiData.atRiskA < kpiData.atRiskB ? (
                    <><span className="font-semibold text-primary-300">{subjectA.name}</span> {t("comparePage.riskFewerA", { name: subjectA.name, a: kpiData.atRiskA, b: kpiData.atRiskB })}</>
                  ) : kpiData.atRiskA > kpiData.atRiskB ? (
                    <><span className="font-semibold text-signal-400">{subjectB.name}</span> {t("comparePage.riskFewerB", { name: subjectB.name, b: kpiData.atRiskB, a: kpiData.atRiskA })}</>
                  ) : (
                    t("comparePage.riskEqual")
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {(!subjectA || !subjectB) && (
          <div className="relative min-h-72 overflow-hidden rounded-2xl border border-border/55 bg-ink-200/72 px-6 py-14 text-center">
            <div aria-hidden className="absolute -right-10 -top-10 size-36 rotate-12 rounded-3xl border-2 border-primary-300/7" />
            <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl border border-primary-300/20 bg-primary-300/9 text-primary-300"><Compare size={23} /></span>
            <p className="font-display text-base font-bold text-txt-1">{t("comparePage.selectBoth")}</p>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-txt-3">{t("comparePage.subtitle")}</p>
          </div>
        )}

        {renderComparison()}
      </div>
      </PlanGate>
  );
}
