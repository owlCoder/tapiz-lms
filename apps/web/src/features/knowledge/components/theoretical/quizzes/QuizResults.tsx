import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { StatusBadge } from "@tapizlabs/ui";
import { quizService } from "@tapizlabs/sdk/knowledge";
import { qk } from "../../../../../shared/queryKeys";
import { PageLoadingState } from "../../../../../shared/components/ui/skeleton/PageLoadingState";
import { InspectorSection } from "../../../../../shared/components/ui/InspectorSection";
import { StatTiles } from "../../../../../shared/components/ui/StatTiles";
import type { QuizStatus } from "../../../models/Quiz";
import { QuizQuestionStats } from "./QuizQuestionStats";
import { DistributionChart, SubmissionsTable, groupByStudent } from "./quiz-results";

const LIVE_REFETCH_INTERVAL_MS = 60_000;

interface QuizResultsProps {
  quizId: number;
  quizStatus?: QuizStatus;
}

export function QuizResults({ quizId, quizStatus }: QuizResultsProps) {
  const { t } = useTranslation("knowledge");
  const [expandedStudentId, setExpandedStudentId] = useState<number | null>(null);
  const [viewAttemptId, setViewAttemptId] = useState<number | null>(null);
  const isLive = quizStatus === "open";

  const { data, isLoading, dataUpdatedAt } = useQuery({
    queryKey: qk.quizResults(quizId),
    queryFn: () => quizService.getResults(quizId).then((response) => response.data),
    refetchInterval: isLive ? LIVE_REFETCH_INTERVAL_MS : false,
  });

  const groups = useMemo(() => groupByStudent(data?.submissions ?? []), [data?.submissions]);

  if (isLoading) return <PageLoadingState />;
  if (!data) return null;

  return (
    <div className="space-y-4 text-left">
      {isLive && (
        <p className="flex flex-wrap items-center gap-2 text-xs text-txt-3">
          <StatusBadge variant="success" label={t("quiz.liveLabel")} />
          {dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : null}
        </p>
      )}

      <StatTiles
        items={[
          { label: t("quiz.statsStudents"), value: groups.length },
          { label: t("quiz.statsAvg"), value: data.avgScore !== null ? data.avgScore.toFixed(1) : "-" },
          { label: t("quiz.statsMaxPoints"), value: data.maxPossible },
        ]}
      />

      {data.totalSubmissions > 0 && (
        <DistributionChart distribution={data.distribution} title={t("quiz.distributionTitle")} />
      )}

      <div>
        <p className="mb-2 text-xs font-semibold text-txt-3">
          {t("quiz.submissionsTitle")} ({data.totalSubmissions})
        </p>
        <SubmissionsTable
          groups={groups}
          expandedStudentId={expandedStudentId}
          viewAttemptId={viewAttemptId}
          onToggleStudent={(studentId) => setExpandedStudentId((current) => (current === studentId ? null : studentId))}
          onToggleAttempt={(attemptId) => setViewAttemptId((current) => (current === attemptId ? null : attemptId))}
          t={t}
        />
      </div>

      <div className="-mx-4 border-t border-(--tapiz-card-border)">
        <InspectorSection title={t("quiz.tabQuestionStats")} collapsible defaultOpen={false}>
          <QuizQuestionStats quizId={quizId} />
        </InspectorSection>
      </div>
    </div>
  );
}
