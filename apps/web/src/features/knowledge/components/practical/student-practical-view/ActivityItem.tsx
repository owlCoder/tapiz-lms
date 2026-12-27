import { ChevronDown, ChevronUp, StatusBadge } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { PracticalActivitySummaryDto } from "../../../models/PracticalActivity";
import { ActivityDetailExpanded } from "./ActivityDetailExpanded";
import { formatDate, isUploadOpen } from "./utils";

interface ActivityItemProps {
  activity: PracticalActivitySummaryDto;
  expanded: boolean;
  anchorId?: string;
  onToggle: () => void;
}

/** One practical activity: its name and deadline, with the task and the submission under it. */
export function ActivityItem({ activity, expanded, anchorId, onToggle }: ActivityItemProps) {
  const { t } = useTranslation("knowledge");
  const openUploads = isUploadOpen(activity);
  const uploadWindow = activity.uploadsOpenAt || activity.uploadsCloseAt
    ? t("practical.uploadRange", { from: formatDate(activity.uploadsOpenAt), to: formatDate(activity.uploadsCloseAt) })
    : t("practical.uploadAlways");
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <div className="overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
      <button type="button" id={anchorId} aria-expanded={expanded} onClick={onToggle} className="flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-txt-1">{activity.title}</span>
          <span className="mt-0.5 block text-xs text-txt-3">
            {activity.activityType} · {uploadWindow}
            {activity.attachmentCount > 0 && ` · ${t("practical.attachments", { count: activity.attachmentCount })}`}
          </span>
          {openUploads && (
            <span className="mt-2 block">
              <StatusBadge variant="success" label={t("practical.uploadOpenBadge")} />
            </span>
          )}
        </span>
        <Chevron size={16} aria-hidden className="mt-0.5 shrink-0 text-txt-4" />
      </button>
      {expanded && <ActivityDetailExpanded activityId={activity.id} uploadOpen={openUploads} />}
    </div>
  );
}
