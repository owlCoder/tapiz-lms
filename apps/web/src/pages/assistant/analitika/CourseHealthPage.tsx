import { useState } from "react";
import { BarChart, EmptyState, FormError, InfoBanner } from "@tapizlabs/ui";
import { ThemedPageHeader as PageHeader } from "../../../shared/components/ui/ThemedPageHeader";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { PlanGate } from "../../../features/plan/PlanGate";
import { ActivityHealthList, CourseHealthSummary, DeadlineHealthList, QuizHealthList, useCourseHealth } from "../../../features/course-health";
import { useNamespace } from "../../../i18n/useNamespace";

export default function CourseHealthPage() {
  const { t } = useNamespace(["analytics", "dashboard"]);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const health = useCourseHealth(subjectId);

  return (
    <PlanGate feature="analytics" header={{ icon: <BarChart size={20} />, title: t("courseHealthUi.title"), subtitle: t("courseHealthUi.subtitle") }}>
      <div className="space-y-5">
        <PageHeader
          icon={<BarChart size={20} />}
          title={t("courseHealthUi.title")}
          subtitle={t("courseHealthUi.subtitle")}
          aside={<SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="w-full" showLoadingState={false} />}
        />
        {!subjectId && <EmptyState glyph="attendance" icon={<BarChart size={24} />} message={t("courseHealth.chooseSubject")} />}
        {subjectId && health.isLoading && <PageLoadingState />}
        {subjectId && health.isError && <FormError message={t("courseHealth.loadError")} />}
        {health.data && <>
          <CourseHealthSummary health={health.data} />
          <div className="grid gap-3 lg:grid-cols-2">
            <InfoBanner text={t("courseHealth.method", { minimum: health.data.thresholds.minimumEntitySample, answers: health.data.thresholds.minimumAnswerSample, completion: health.data.thresholds.lowCompletionPercent, abandonment: health.data.thresholds.highAbandonmentPercent, wrong: health.data.thresholds.highWrongAnswerPercent })} />
            <InfoBanner text={t("courseHealth.materialCoverage", { count: health.data.coverage.materials.publishedCount })} />
          </div>
          <div className="grid gap-5 xl:grid-cols-2"><ActivityHealthList activities={health.data.activities} /><QuizHealthList quizzes={health.data.quizzes} /></div>
          <DeadlineHealthList deadlines={health.data.deadlines} />
        </>}
      </div>
    </PlanGate>
  );
}
