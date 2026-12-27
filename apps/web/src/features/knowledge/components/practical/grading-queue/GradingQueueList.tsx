import { useMemo, useState } from "react";
import { PageLoadingState } from "../../../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import { CheckCircle, EmptyState, StatusBadge } from "@tapizlabs/ui";
import { ListDetail } from "../../../../../shared/components/ui/ListDetail";
import { SelectList } from "../../../../../shared/components/ui/SelectList";
import type { UngradedSubmissionDto } from "../../../models";
import { GradingDetail } from "./GradingDetail";
import { isOverdue } from "./utils";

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
  const sorted = useMemo(() => sortByUrgency(items), [items]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // On a wide screen the most urgent one is open from the start.
  const shown = sorted.find((item) => item.submissionId === selectedId) ?? sorted[0] ?? null;

  if (isLoading) {
    return (
      <PageLoadingState />
    );
  }

  if (!shown) {
    return (
      <EmptyState
        size="large"
        icon={<CheckCircle />}
        title={t("gradingQueue.emptyTitle")}
        description={t("gradingQueue.emptyDescription")}
      />
    );
  }

  return (
    <ListDetail
      chosen={selectedId !== null}
      list={(
        <SelectList
          items={sorted.map((item) => ({
            id: item.submissionId,
            title: item.studentName,
            meta: `${item.activityTitle} · ${item.subjectName}`,
            badge: isOverdue(item.deadline) ? <StatusBadge variant="danger" label={t("gradingQueue.overdue")} /> : undefined,
          }))}
          selectedId={shown.submissionId}
          onSelect={setSelectedId}
          search={{ placeholder: t("gradingQueue.search"), noMatches: t("gradingQueue.noMatches") }}
        />
      )}
      detail={<GradingDetail key={shown.submissionId} item={shown} onBack={() => setSelectedId(null)} onGraded={() => setSelectedId(null)} />}
    />
  );
}
