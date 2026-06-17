import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { BarChart, FileText } from "@tapizlabs/ui";
import { quizService } from "@tapizlabs/sdk/knowledge";
import type { QuizStatus } from "../../models/Quiz";
import { QuizQuestionStats } from "./QuizQuestionStats";
import {
  DistributionChart,
  QuizResultsSkeleton,
  SubmissionsTable,
  groupByStudent,
} from "./quiz-results";
import {
  segmentedTabButtonClass,
  segmentedTabContainerClass,
  segmentedTabIconClass,
} from "../../../../shared/components/ui/segmentedTabStyles";

const LIVE_REFETCH_INTERVAL_MS = 60_000;

interface QuizResultsProps {
  quizId: number;
  quizTitle: string;
  quizStatus?: QuizStatus;
  inPanel?: boolean;
}

type ResultsTab = "submissions" | "question-stats";

export function QuizResults({ quizId, quizTitle, quizStatus, inPanel = false }: QuizResultsProps) {
  const { t } = useTranslation("knowledge");
  const [activeTab, setActiveTab] = useState<ResultsTab>("submissions");
  const [expandedStudentId, setExpandedStudentId] = useState<number | null>(null);
  const [viewAttemptId, setViewAttemptId] = useState<number | null>(null);
  const isLive = quizStatus === "open";

  const { data, isLoading, dataUpdatedAt } = useQuery({
    queryKey: qk.quizResults(quizId),
    queryFn: () => quizService.getResults(quizId).then((response) => response.data),
    refetchInterval: isLive ? LIVE_REFETCH_INTERVAL_MS : false,
  });

  const groups = useMemo(() => groupByStudent(data?.submissions ?? []), [data?.submissions]);

  const lastUpdatedLabel = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString()
    : null;

  if (isLoading) return <QuizResultsSkeleton />;
  if (!data) return null;

  return (
    <div className={inPanel ? "space-y-4" : "space-y-6"}>
      {inPanel ? (
        <div className="rounded-xl border border-border bg-ink-200 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-txt-3">{t("quiz.resultsSubtitle")}</p>
            {isLive && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-good/30 bg-good/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-good">
                <span className="h-1.5 w-1.5 rounded-full bg-good animate-pulse" />
                {t("quiz.liveLabel")}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-txt-4">
            {quizTitle}
            {isLive && lastUpdatedLabel && <span className="ml-2 text-txt-3">{lastUpdatedLabel}</span>}
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-xl border border-border border-t-2 border-t-primary-300 bg-ink-200 px-4 py-3.5">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-300/10 text-primary-300 ring-1 ring-inset ring-primary-300/20">
            <FileText size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate font-display text-base font-bold text-txt-1">{quizTitle}</h3>
              {isLive && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-good/30 bg-good/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-good">
                  <span className="h-1.5 w-1.5 rounded-full bg-good animate-pulse" />
                  {t("quiz.liveLabel")}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-txt-4">
              {t("quiz.resultsSubtitle")}
              {isLive && lastUpdatedLabel && <span className="ml-2 text-txt-3">{lastUpdatedLabel}</span>}
            </p>
          </div>
        </div>
      )}

      <div className={`${segmentedTabContainerClass} grid grid-cols-2`}>
        {([
          { id: "submissions" as const, label: t("quiz.tabSubmissions"), icon: <FileText size={13} /> },
          { id: "question-stats" as const, label: t("quiz.tabQuestionStats"), icon: <BarChart size={13} /> },
        ]).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={segmentedTabButtonClass({ active: activeTab === tab.id })}
          >
            <span className={segmentedTabIconClass(activeTab === tab.id)}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "question-stats" && <QuizQuestionStats quizId={quizId} compact={inPanel} />}

      {activeTab === "submissions" && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: t("quiz.statsStudents"), value: groups.length },
              { label: t("quiz.statsAvg"), value: data.avgScore !== null ? data.avgScore.toFixed(1) : "-" },
              { label: t("quiz.statsMaxPoints"), value: data.maxPossible },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-border bg-ink-200 px-4 py-4 text-center">
                <p className="font-display text-3xl font-bold tabular-nums text-primary-300">{stat.value}</p>
                <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[.14em] text-txt-4">{stat.label}</p>
              </div>
            ))}
          </div>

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
              compact={inPanel}
              onToggleStudent={(studentId) =>
                setExpandedStudentId((currentId) => (currentId === studentId ? null : studentId))
              }
              onToggleAttempt={(attemptId) =>
                setViewAttemptId((currentId) => (currentId === attemptId ? null : attemptId))
              }
              t={t}
            />
          </div>
        </>
      )}
    </div>
  );
}
