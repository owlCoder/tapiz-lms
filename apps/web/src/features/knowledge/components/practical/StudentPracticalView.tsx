import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { qk } from "../../../../shared/queryKeys";
import { practicalService } from "@tapizlabs/sdk/knowledge";
import * as Icon from "@tapizlabs/ui";
import { LIST_ROW_PADDING_CLASSNAME, LIST_ROW_SHELL_CLASSNAME } from "../../../../shared/components/ui/listRowStyles";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import {
  ActivityDetailExpanded,
  StudentPracticalViewEmptyState,
  StudentPracticalViewLoading,
  formatDate,
  isUploadOpen,
} from "./student-practical-view";

interface StudentPracticalViewProps {
  subjectId: number;
  initialActivityId?: number;
}

const PAGE_SIZE = 6;

export function StudentPracticalView({ subjectId, initialActivityId }: StudentPracticalViewProps) {
  const { t } = useTranslation("knowledge");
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
      {pagedActivities.map((activity) => {
        const expanded = openId === activity.id;
        const openUploads = isUploadOpen(activity);

        return (
          <div key={activity.id} className="[contain-intrinsic-size:auto_96px] [content-visibility:auto]">
            <button
              type="button"
              id={activity.id === initialActivityId ? `notification-activity-${activity.id}` : undefined}
              className={`${LIST_ROW_SHELL_CLASSNAME} ${LIST_ROW_PADDING_CLASSNAME} block w-full text-left ${
                expanded ? "rounded-b-none border-b-transparent" : ""
              }`}
              onClick={() => setOpenId(expanded ? null : activity.id)}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8">
                  <Icon.FileText size={16} className="text-primary-300" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-txt-1">{activity.title}</p>
                    <span className="rounded-full shrink-0 border border-border bg-ink-200 px-2 py-0.5 text-xs text-txt-3">
                      {activity.activityType}
                    </span>
                    {openUploads ? (
                      <span className="rounded-full shrink-0 border border-good/40 bg-good/10 px-2 py-0.5 text-xs font-medium text-good">
                        {t("practical.uploadOpenBadge")}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-xs text-txt-3">
                      {t("practical.uploadRange", {
                        from: formatDate(activity.uploadsOpenAt),
                        to: formatDate(activity.uploadsCloseAt),
                      })}
                    </span>
                    <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-xs text-txt-3">
                      {t("practical.attachments", { count: activity.attachmentCount })}
                    </span>
                  </div>
                </div>

                <Icon.ChevronDown
                  size={14}
                  className={`shrink-0 text-txt-4 transition-transform duration-150 ${
                    expanded ? "rotate-180" : "rotate-0"
                  }`}
                />
              </div>
            </button>

            {expanded && <ActivityDetailExpanded activityId={activity.id} uploadOpen={openUploads} />}
          </div>
        );
      })}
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
