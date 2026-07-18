import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { EmptyState, Skeleton } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { UngradedSubmissionDto } from "../../../models";
import { useGradingQueue } from "./useGradingQueue";
import { GradingQueueRow } from "./GradingQueueRow";

/** Sorts by urgency: overdue/soonest deadline first, then by submission date (oldest first) when no deadline. */
function sortByUrgency(items: UngradedSubmissionDto[]): UngradedSubmissionDto[] {
  return [...items].sort((a, b) => {
    if (a.deadline && b.deadline) return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    if (a.deadline) return -1;
    if (b.deadline) return 1;
    return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
  });
}

export function GradingQueueList() {
  const { t } = useTranslation("knowledge");
  const navigate = useNavigate();
  const { data: items = [], isLoading } = useGradingQueue();
  const sorted = useMemo(() => sortByUrgency(items), [items]);

  const handleOpen = (item: UngradedSubmissionDto) => {
    navigate(`/assistant/knowledge?subjectId=${item.subjectId}&activityId=${item.activityId}`);
  };

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[0, 1, 2].map((index) => (
          <div key={index} className="rounded-lg border border-border-hi bg-ink-300 px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-8 w-20" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (sorted.length === 0) {
    return (
      <EmptyState
        icon={<Icon.CheckCircle size={28} />}
        title={t("gradingQueue.emptyTitle")}
        description={t("gradingQueue.emptyDescription")}
      />
    );
  }

  return (
    <div className="space-y-2">
      {sorted.map((item) => (
        <GradingQueueRow key={item.submissionId} item={item} onOpen={handleOpen} />
      ))}
    </div>
  );
}
