// Komparacija izmedu dva predmeta — prisustvo, at-risk studenti, trendovi.
import { useState, useMemo } from "react";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { useAttendanceStats, useAttendanceMatrix } from "../../../features/attendance/hooks/useAttendanceQueries";
import { useMySubjects } from "../../../features/subjects/hooks/useSubjectQueries";
import { Compare, BarChart, Alert, Info, Activity } from "../../../shared/components/icons";
import { calcAvgAttendance, calcAtRiskCount } from "../../../utils/comparisonHelpers";
import { SubjectPicker } from "../../../features/analytics/components/comparison/SubjectPicker";
import { SubjectSummaryCard } from "../../../features/analytics/components/comparison/SubjectSummaryCard";
import { TrendCompareChart } from "../../../features/analytics/components/comparison/TrendCompareChart";
import { DistCompareChart } from "../../../features/analytics/components/comparison/DistCompareChart";
import { AtRiskList } from "../../../features/analytics/components/comparison/AtRiskList";
import type { Subject } from "../../../shared/models/Subject";
import { DirectComparison } from "../../../features/analytics/components/comparison/DirectComparation";
import { SkeletonSubjectComparationPage } from "../../../shared/components/ui/skeleton/SubjectCompareSkeleton";
import { PlanGate } from "../../../features/plan/PlanGate";

export default function SubjectComparisonPage() {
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
      totalAbsencesA: avgAbsencesA,   // average absences per student
      totalAbsencesB: avgAbsencesB,
    } as const; // as const helps but we need explicit type for props
  }, [statsA, statsB, subjectA, subjectB]);
  const renderComparison = () => {
    if (!subjectA || !subjectB) return null;
    if (loading) {
      return (
        <SkeletonSubjectComparationPage />
      );
    }
    if (!ready || !kpiData) return null;

    return (
      <div className="space-y-4">
        {/* Row 1: Subject summary cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SubjectSummaryCard subject={subjectA} stats={statsA!} colorTheme="primary" />
          <SubjectSummaryCard subject={subjectB} stats={statsB!} colorTheme="amber" />
        </div>

        {/* Row 2: Direktno poredenje (full width) */}
        {kpiData && (
          <DirectComparison
            {...kpiData}
            nameA={subjectA.name}
            nameB={subjectB.name}
          />
        )}

        {/* Row 3: Distribucija prisustva + Trend prisustva (2 columns) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {matrixA && matrixB && (
            <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-50">
                  <BarChart size={16} className="text-primary-600" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Distribucija prisustva</h3>
                  <p className="text-xs text-gray-400">Broj studenata po procentu prisustva (grupisano po 20%)</p>
                </div>
              </div>
              <DistCompareChart matrixA={matrixA} matrixB={matrixB} nameA={subjectA.name} nameB={subjectB.name} />
            </div>
          )}

          {statsA && statsB && (
            <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-50">
                  <Activity size={16} className="text-primary-600" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Trend prisustva</h3>
                  <p className="text-xs text-gray-400">Procenat prisutnih po terminu</p>
                </div>
              </div>
              <TrendCompareChart statsA={statsA} statsB={statsB} nameA={subjectA.name} nameB={subjectB.name} />
            </div>
          )}
        </div>

        {/* Row 4: At-risk studenti (2 columns) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-50">
                <Alert size={16} className="text-primary-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">{subjectA.name}</h3>
                <p className="text-xs text-gray-400">Studenti sa prekoracenjem praga izostanaka</p>
              </div>
            </div>
            <AtRiskList stats={statsA!} threshold={kpiData.threshA} colorTheme="primary" />
          </div>
          <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-50">
                <Alert size={16} className="text-primary-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">{subjectB.name}</h3>
                <p className="text-xs text-gray-400">Studenti sa prekoracenjem praga izostanaka</p>
              </div>
            </div>
            <AtRiskList stats={statsB!} threshold={kpiData.threshB} colorTheme="amber" />
          </div>
        </div>
      </div>
    );
  };

  return (
    <Layout wide>
      <PlanGate feature="analytics">
      <div className="space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Compare size={18} className="text-primary-600 mt-1" />}
          title="Komparacija predmeta"
          subtitle="Poredenje analitike prisustva izmedu dva predmeta"
        />

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>
            Uporedite prisustvo, trend i rizicne studente izmedu dva predmeta. Korisno za otkrivanje razlika u pohadanju nastave.
          </p>
        </div>

        <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
              <Compare size={18} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Odaberite predmete</h3>
              <p className="text-xs text-primary-600 mt-0.5">Izaberite dva predmeta za detaljno poredenje</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-5 md:items-end">
            <SubjectPicker
              label="Predmet A"
              value={subjectA?.id ?? null}
              onChange={(_, s) => setSubjectA(s)}
              subjects={subjects}
              exclude={subjectB?.id}
              colorClass="text-primary-700"
            />
            <div className="flex items-center justify-center pb-2">
              <div className="w-8 h-8 rounded-full bg-primary-50 flex items-center justify-center">
                <Compare size={14} className="text-primary-500" />
              </div>
            </div>
            <SubjectPicker
              label="Predmet B"
              value={subjectB?.id ?? null}
              onChange={(_, s) => setSubjectB(s)}
              subjects={subjects}
              exclude={subjectA?.id}
              colorClass="text-amber-600"
            />
          </div>
        </div>
        {subjectA && subjectB && ready && kpiData && (
          <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-4">
            {/* Flex container that aligns icon with whole text block */}
            <div className="flex gap-3">
              {/* Icon - vertically centered relative to title + description */}
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-100 shrink-0 mt-0.5">
                <Info size={16} className="text-primary-600" />
              </div>

              {/* Text content as a column */}
              <div className="flex-1">
                {/* Title row */}
                <p className="text-sm font-semibold text-gray-800 mb-2">
                  Zakljucak poredenja
                </p>

                {/* Description row */}
                <p className="text-sm text-gray-700 leading-relaxed">
                  {kpiData.avgA > kpiData.avgB ? (
                    <>
                      <span className="font-semibold text-primary-600">{subjectA.name}</span> ima bolje prosecno prisustvo ({kpiData.avgA}% / {kpiData.avgB}%).
                    </>
                  ) : kpiData.avgA < kpiData.avgB ? (
                    <>
                      <span className="font-semibold text-amber-600">{subjectB.name}</span> ima bolje prosecno prisustvo ({kpiData.avgB}% / {kpiData.avgA}%).
                    </>
                  ) : (
                    "Oba predmeta imaju jednako prosecno prisustvo."
                  )}{" "}
                  {kpiData.atRiskA < kpiData.atRiskB ? (
                    <>
                      <span className="font-semibold text-primary-600">{subjectA.name}</span> ima manje rizicnih studenata ({kpiData.atRiskA} / {kpiData.atRiskB}).
                    </>
                  ) : kpiData.atRiskA > kpiData.atRiskB ? (
                    <>
                      <span className="font-semibold text-amber-600">{subjectB.name}</span> ima manje rizicnih studenata ({kpiData.atRiskB} / {kpiData.atRiskA}).
                    </>
                  ) : (
                    "Oba predmeta imaju jednak broj rizicnih studenata."
                  )}
                </p>
              </div>
            </div>
          </div>
        )}
        {(!subjectA || !subjectB) && (
          <div className="rounded-xl border border-primary-100 bg-white shadow-sm">
            <EmptyState
              icon={<Compare size={40} className="text-primary-300" />}
              message="Odaberite oba predmeta da biste videli poredenje"
            />
          </div>
        )}

        {renderComparison()}
      </div>
      </PlanGate>
    </Layout>
  );
}