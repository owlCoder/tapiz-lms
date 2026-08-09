import { useMemo } from "react";
import { PageLoadingState } from "../../../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { EmptyState, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { UngradedSubmissionDto } from "../../../models";
import { GradingQueueRow } from "./GradingQueueRow";
import { assistantRoutes } from "../../../../../app/routing/routeCatalog";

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
    navigate(`${assistantRoutes.assessments}?subjectId=${item.subjectId}&activityId=${item.activityId}`);
  };

  if (isLoading) {
    return (
      <PageLoadingState />
    );
  }

  if (sorted.length === 0) {
    return (
      <Surface padding="none" className="overflow-hidden">
        <EmptyState glyph="grades"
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
