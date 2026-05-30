import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { practicalService } from "../../services/knowledgeService";
import * as Icon from "../../../../shared/components/icons";
import {
  ActivityDetailExpanded,
  StudentPracticalViewEmptyState,
  StudentPracticalViewLoading,
  formatDate,
  isUploadOpen,
} from "./student-practical-view";

interface StudentPracticalViewProps {
  subjectId: number;
}

export function StudentPracticalView({ subjectId }: StudentPracticalViewProps) {
  const { data: activities = [], isLoading } = useQuery({
    queryKey: qk.practicalActivities(subjectId),
    queryFn: () => practicalService.list(subjectId).then((response) => response.data),
  });

  const [openId, setOpenId] = useState<number | null>(null);

  if (isLoading) return <StudentPracticalViewLoading />;
  if (activities.length === 0) return <StudentPracticalViewEmptyState />;

  return (
    <div className="space-y-3">
      {activities.map((activity) => {
        const expanded = openId === activity.id;
        const openUploads = isUploadOpen(activity);

        return (
          <div key={activity.id}>
            <div
              className="cursor-pointer border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-4 py-3"
              onClick={() => setOpenId(expanded ? null : activity.id)}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <p className="text-sm font-semibold text-[var(--color-txt-1)]">{activity.title}</p>
                    <span className="border border-[var(--color-border-hi)] bg-[var(--color-ink-400)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-txt-3)]">
                      {activity.activityType}
                    </span>
                    {openUploads && (
                      <span className="border border-[var(--color-good)] bg-[rgba(77,214,163,0.1)] px-1.5 py-0.5 text-[10px] text-[var(--color-good)]">
                        Upload otvoren
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-[var(--color-txt-4)]">
                    <span>
                      Upload: {formatDate(activity.uploadsOpenAt)} - {formatDate(activity.uploadsCloseAt)}
                    </span>
                    <span>{activity.attachmentCount} fajlova zadatka</span>
                  </div>
                </div>
                <Icon.ChevronDown
                  size={14}
                  className={`text-[var(--color-txt-4)] transition-transform duration-150 ${
                    expanded ? "rotate-180" : "rotate-0"
                  }`}
                />
              </div>
            </div>

            {expanded && <ActivityDetailExpanded activityId={activity.id} uploadOpen={openUploads} />}
          </div>
        );
      })}
    </div>
  );
}
