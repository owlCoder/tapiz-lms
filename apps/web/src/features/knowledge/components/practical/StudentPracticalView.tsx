import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { qk } from "../../../../shared/queryKeys";
import { practicalService } from "@tapizlabs/sdk/knowledge";
import * as Icon from "@tapizlabs/ui";
import { LIST_ROW_PADDING_CLASSNAME, LIST_ROW_SHELL_CLASSNAME } from "../../../../shared/components/ui/listRowStyles";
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
  const { t } = useTranslation("knowledge");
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
            <button
              type="button"
              className={`${LIST_ROW_SHELL_CLASSNAME} ${LIST_ROW_PADDING_CLASSNAME} block w-full text-left ${
                expanded ? "rounded-b-none border-b-transparent" : ""
              }`}
              onClick={() => setOpenId(expanded ? null : activity.id)}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-primary-300/15 bg-tint-lavender">
                  <Icon.FileText size={16} className="text-primary-300" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-base font-semibold text-txt-1">{activity.title}</p>
                    <span className="rounded-full shrink-0 border border-border-hi bg-ink-400 px-2 py-0.5 text-[11px] text-txt-3">
                      {activity.activityType}
                    </span>
                    {openUploads && (
                      <span className="rounded-full shrink-0 border border-good/40 bg-good/10 px-2 py-0.5 text-[11px] font-medium text-good">
                        {t("practical.uploadOpenBadge")}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-border-hi bg-ink-400 px-2 py-0.5 text-[11px] text-txt-3">
                      {t("practical.uploadRange", {
                        from: formatDate(activity.uploadsOpenAt),
                        to: formatDate(activity.uploadsCloseAt),
                      })}
                    </span>
                    <span className="rounded-full border border-border-hi bg-ink-400 px-2 py-0.5 text-[11px] text-txt-3">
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
    </div>
  );
}

