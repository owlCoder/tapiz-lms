import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { practicalService } from "@tapizlabs/sdk/knowledge";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import {
  ActivityItem,
  StudentPracticalViewEmptyState,
  StudentPracticalViewLoading,
} from "./student-practical-view";

interface StudentPracticalViewProps {
  subjectId: number;
  initialActivityId?: number;
}

const PAGE_SIZE = 6;

export function StudentPracticalView({ subjectId, initialActivityId }: StudentPracticalViewProps) {
  const { data: activities = [], isLoading } = useQuery({
    queryKey: qk.practicalActivities(subjectId),
    queryFn: () => practicalService.list(subjectId).then((response) => response.data),
  });

  const [openId, setOpenId] = useState<number | null>(initialActivityId ?? null);
  const [requestedPage, setRequestedPage] = useState(1);

  if (isLoading) return <StudentPracticalViewLoading />;
  if (activities.length === 0) return <StudentPracticalViewEmptyState />;

  const totalPages = Math.ceil(activities.length / PAGE_SIZE);
  const targetIndex = initialActivityId ? activities.findIndex((activity) => activity.id === initialActivityId) : -1;
  const targetPage = targetIndex >= 0 ? Math.floor(targetIndex / PAGE_SIZE) + 1 : requestedPage;
  const page = Math.min(targetPage, totalPages);
  const pagedActivities = activities.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-3">
      {pagedActivities.map((activity) => (
        <ActivityItem
          key={activity.id}
          activity={activity}
          expanded={openId === activity.id}
          anchorId={activity.id === initialActivityId ? `notification-activity-${activity.id}` : undefined}
          onToggle={() => setOpenId(openId === activity.id ? null : activity.id)}
        />
      ))}
      {totalPages > 1 ? (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={activities.length}
          pageSize={PAGE_SIZE}
          onChange={(nextPage) => {
            setOpenId(null);
            setRequestedPage(nextPage);
          }}
        />
      ) : null}
    </div>
  );
}
