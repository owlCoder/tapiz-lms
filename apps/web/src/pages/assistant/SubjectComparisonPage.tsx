// Komparacija između dva predmeta — prisustvo, at-risk studenti, trendovi.
import { useState, useMemo } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { EmptyState } from "../../components/shared/EmptyState";
import { useAttendanceStats, useAttendanceMatrix, useMySubjects } from "../../hooks/useQueries";
import { Compare, BarChart, Alert, Info, Activity } from "../../components/icons";
import { calcAvgAttendance, calcAtRiskCount } from "../../utils/comparisonHelpers";
import { SubjectPicker } from "../../components/comparison/SubjectPicker";
import { SubjectSummaryCard } from "../../components/comparison/SubjectSummaryCard";
import { TrendCompareChart, DistCompareChart } from "../../components/comparison/CompareCharts";
import { AtRiskList } from "../../components/comparison/AtRiskList";
import type { Subject } from "../../models/subjects/Subject";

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
    };
  }, [statsA, statsB, subjectA, subjectB]);

  const renderComparison = () => {
  if (!subjectA || !subjectB) return null;
  if (loading) {
    return (
      <div className="rounded-xl border border-primary-50 bg-white shadow-sm text-center py-16">
        <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-gray-400">Učitavanje podataka...</p>
      </div>
    );
  }
  if (!ready || !kpiData) return null;

  return (
    <div className="space-y-2.5">
      {/* Row 1: Subject summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SubjectSummaryCard subject={subjectA} stats={statsA!} colorTheme="primary" />
        <SubjectSummaryCard subject={subjectB} stats={statsB!} colorTheme="amber" />
      </div>

      {/* Row 2: Direktno poređenje + Distribucija prisustva (2 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Direktno poređenje */}
        <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-50">
              <BarChart size={16} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Direktno poređenje</h3>
              <p className="text-xs text-gray-400">Uporedni pregled ključnih pokazatelja</p>
            </div>
          </div>
          <div className="divide-y divide-primary-50">
            {([
              { label: "Prosečno prisustvo", valA: `${kpiData.avgA}%`, valB: `${kpiData.avgB}%`, betterA: kpiData.avgA > kpiData.avgB, betterB: kpiData.avgB > kpiData.avgA, betterLabel: "Bolji", danger: false },
              { label: "Upisanih studenata", valA: String(kpiData.enrolledA), valB: String(kpiData.enrolledB), betterA: kpiData.enrolledA > kpiData.enrolledB, betterB: kpiData.enrolledB > kpiData.enrolledA, betterLabel: "Više", danger: false },
              { label: "Održanih termina", valA: String(kpiData.sessionsA), valB: String(kpiData.sessionsB), betterA: kpiData.sessionsA > kpiData.sessionsB, betterB: kpiData.sessionsB > kpiData.sessionsA, betterLabel: "Više", danger: false },
              { label: `At-risk (prag ${kpiData.threshA})`, valA: String(kpiData.atRiskA), valB: String(kpiData.atRiskB), betterA: kpiData.atRiskA < kpiData.atRiskB, betterB: kpiData.atRiskB < kpiData.atRiskA, betterLabel: "Manje", danger: true },
            ] as const).map((row) => (
              <div key={row.label} className="grid grid-cols-3 gap-3 py-2.5">
                <div className="text-right font-medium text-gray-700 text-sm">{row.label}</div>
                <div className="text-center text-xs text-gray-400">vs</div>
                <div className="text-left font-medium text-gray-700 text-sm">{row.label}</div>
                <div className={`text-right text-lg font-bold ${row.danger ? "text-red-600" : "text-gray-900"}`}>{row.valA}</div>
                <div />
                <div className={`text-left text-lg font-bold ${row.danger ? "text-red-600" : "text-gray-900"}`}>{row.valB}</div>
                <div className="text-right text-xs text-emerald-600">{row.betterA ? `+ ${row.betterLabel}` : (!row.betterA && !row.betterB) ? "=" : ""}</div>
                <div />
                <div className="text-left text-xs text-emerald-600">{row.betterB ? `+ ${row.betterLabel}` : (!row.betterA && !row.betterB) ? "=" : ""}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Distribucija prisustva */}
        {matrixA && matrixB && (
          <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5">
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
      </div>

      {/* Row 3: Trend prisustva (full width) */}
      {statsA && statsB && statsA.perSession.length > 0 && statsB.perSession.length > 0 && (
        <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5">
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

      {/* Row 4: At-risk studenti (2 cols) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-md bg-red-100 flex items-center justify-center">
              <Alert size={18} className="text-red-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">{subjectA.name}</h3>
              <p className="text-xs text-gray-400">Studenti sa prekoračenjem praga izostanaka</p>
            </div>
          </div>
          <AtRiskList stats={statsA!} threshold={kpiData.threshA} colorTheme="primary" />
        </div>
        <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-md bg-amber-100 flex items-center justify-center">
              <Alert size={18} className="text-amber-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">{subjectB.name}</h3>
              <p className="text-xs text-gray-400">Studenti sa prekoračenjem praga izostanaka</p>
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
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Compare size={18} className="text-primary-600 mt-1" />}
          title="Komparacija predmeta"
          subtitle="Poređenje analitike prisustva između dva predmeta"
        />

        <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
              <Compare size={18} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Odaberite predmete</h3>
              <p className="text-xs text-primary-600 mt-0.5">Izaberite dva predmeta za detaljno poređenje</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-5 items-end">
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
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-100 shrink-0">
                <Info size={16} className="text-primary-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800 mb-1">Zaključak poređenja</p>
                <p className="text-sm text-gray-700 leading-relaxed">
                  {kpiData.avgA > kpiData.avgB
                    ? `${subjectA.name} ima bolje prosečno prisustvo (${kpiData.avgA}% vs ${kpiData.avgB}%).`
                    : kpiData.avgA < kpiData.avgB
                      ? `${subjectB.name} ima bolje prosečno prisustvo (${kpiData.avgB}% vs ${kpiData.avgA}%).`
                      : "Oba predmeta imaju jednako prosečno prisustvo."}{" "}
                  {kpiData.atRiskA < kpiData.atRiskB
                    ? `${subjectA.name} ima manje rizičnih studenata (${kpiData.atRiskA} vs ${kpiData.atRiskB}).`
                    : kpiData.atRiskA > kpiData.atRiskB
                      ? `${subjectB.name} ima manje rizičnih studenata (${kpiData.atRiskB} vs ${kpiData.atRiskA}).`
                      : "Oba predmeta imaju jednak broj rizičnih studenata."}
                </p>
              </div>
            </div>
          </div>
        )}

        {(!subjectA || !subjectB) && (
          <div className="rounded-xl border border-primary-50 bg-white shadow-sm">
            <EmptyState
              icon={<Compare size={40} className="text-primary-300" />}
              message="Odaberite oba predmeta da biste videli poređenje"
            />
          </div>
        )}

        {renderComparison()}
      </div>
    </Layout>
  );
}
