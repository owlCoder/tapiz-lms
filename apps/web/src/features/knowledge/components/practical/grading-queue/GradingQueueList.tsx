import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { EmptyState, Skeleton, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { UngradedSubmissionDto } from "../../../models";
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

interface GradingQueueListProps {
  items: UngradedSubmissionDto[];
  isLoading: boolean;
}

export function GradingQueueList({ items, isLoading }: GradingQueueListProps) {
  const { t } = useTranslation("knowledge");
  const navigate = useNavigate();
  const sorted = useMemo(() => sortByUrgency(items), [items]);

  const handleOpen = (item: UngradedSubmissionDto) => {
    navigate(`/assistant/knowledge?subjectId=${item.subjectId}&activityId=${item.activityId}`);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {[0, 1, 2, 3].map((index) => (
          <Surface key={index} padding="md" className="min-h-44 space-y-4">
            <div className="flex items-start gap-3">
              <Skeleton className="size-11 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-6 w-16 rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
            <div className="flex justify-end">
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
          </Surface>
        ))}
      </div>
    );
  }

  if (sorted.length === 0) {
    return (
      <Surface padding="none" className="overflow-hidden">
        <EmptyState
          icon={<Icon.CheckCircle size={24} />}
          title={t("gradingQueue.emptyTitle")}
          description={t("gradingQueue.emptyDescription")}
        />
      </Surface>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
      {sorted.map((item) => (
        <GradingQueueRow key={item.submissionId} item={item} onOpen={handleOpen} />
      ))}
    </div>
  );
}
