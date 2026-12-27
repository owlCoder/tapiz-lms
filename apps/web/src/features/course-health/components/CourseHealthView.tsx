import { FormError, Info } from "@tapizlabs/ui";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useNamespace } from "../../../i18n/useNamespace";
import { useCourseHealth } from "../hooks/useCourseHealth";
import { ActivityHealthList } from "./ActivityHealthList";
import { CourseHealthSummary } from "./CourseHealthSummary";
import { DeadlineHealthList } from "./DeadlineHealthList";
import { QuizHealthList } from "./QuizHealthList";

/** Where a subject is losing students: unfinished activities, hard quizzes and crowded deadlines. */
export function CourseHealthView({ subjectId }: { subjectId: number }) {
  const { t } = useNamespace(["analytics", "dashboard"]);
  const health = useCourseHealth(subjectId);

  return (
    <>
      <ScreenTitle title={t("courseHealthUi.title")} subtitle={t("courseHealthUi.subtitle")} />
      {health.isLoading && <PageLoadingState />}
      {health.isError && <FormError message={t("courseHealth.loadError")} />}
      {health.data && (
        <div className="space-y-3">
          <CourseHealthSummary health={health.data} />
          <div className="grid items-start gap-3 lg:grid-cols-3">
            <ActivityHealthList activities={health.data.activities} />
            <QuizHealthList quizzes={health.data.quizzes} />
            <DeadlineHealthList deadlines={health.data.deadlines} />
          </div>
          <p className="flex items-start gap-2 text-xs text-txt-3">
            <Info size={14} aria-hidden className="mt-0.5 shrink-0" />
            <span>
              {t("courseHealth.method", { minimum: health.data.thresholds.minimumEntitySample, answers: health.data.thresholds.minimumAnswerSample, completion: health.data.thresholds.lowCompletionPercent, abandonment: health.data.thresholds.highAbandonmentPercent, wrong: health.data.thresholds.highWrongAnswerPercent })}{" "}
              {t("courseHealth.materialCoverage", { count: health.data.coverage.materials.publishedCount })}
            </span>
          </p>
        </div>
      )}
    </>
  );
}
