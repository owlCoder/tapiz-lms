import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { practicalService } from "@tapizlabs/sdk/knowledge";
import { ActionMenu, Button, Edit, Ellipsis, StatusBadge, Trash } from "@tapizlabs/ui";
import { DetailPane } from "../../../../shared/components/ui/DetailPane";
import { InspectorSection } from "../../../../shared/components/ui/InspectorSection";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { qk } from "../../../../shared/queryKeys";
import type { PracticalActivitySummaryDto } from "../../models/PracticalActivity";
import { formatDate } from "./practical-activity-detail";
import { PracticalSubmissions } from "./practical-activity-detail/PracticalSubmissions";
import { PracticalTask } from "./practical-activity-detail/PracticalTask";

interface PracticalActivityDetailProps {
  summary: PracticalActivitySummaryDto;
  subjectId: number;
  loadingEdit: boolean;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** The selected activity: its task, and the work handed in for it. */
export function PracticalActivityDetail({ summary, subjectId, loadingEdit, onBack, onEdit, onDelete }: PracticalActivityDetailProps) {
  const { t } = useTranslation("knowledge");

  const { data: activity } = useQuery({
    queryKey: qk.practicalActivity(summary.id),
    queryFn: () => practicalService.get(summary.id).then((response) => response.data),
  });

  return (
    <DetailPane
      title={summary.title}
      back={{ label: t("banks.backToList"), onBack }}
      meta={(
        <>
          <StatusBadge variant="default" label={summary.activityType} />
          <span>
            {summary.uploadsOpenAt || summary.uploadsCloseAt
              ? t("practical.uploadRange", { from: formatDate(summary.uploadsOpenAt), to: formatDate(summary.uploadsCloseAt) })
              : t("practical.uploadAlways")}
          </span>
          {activity && <span>{t("practical.maxSize", { size: activity.maxFileSizeMb })}</span>}
          {activity?.visibleFrom && <span>{t("practical.visibleFrom")} {formatDate(activity.visibleFrom)}</span>}
        </>
      )}
      actions={(
        <>
          <Button size="sm" icon={<Edit size={15} />} loading={loadingEdit} onClick={onEdit}>{t("practical.edit")}</Button>
          <ActionMenu
            label={t("practical.actions")}
            icon={<Ellipsis size={16} />}
            buttonIconOnly
            buttonVariant="ghost"
            items={[{ key: "delete", label: t("practical.delete"), icon: <Trash size={15} />, danger: true, onSelect: onDelete }]}
          />
        </>
      )}
    >
      {!activity ? <PageLoadingState /> : (
        <>
          {/* Grading comes first; the task itself is one click away once there is work to grade. */}
          <div className="-mx-4 -mt-4">
            <InspectorSection title={t("practical.taskDescription")} collapsible defaultOpen={summary.submissionCount === 0}>
              <PracticalTask activity={activity} subjectId={subjectId} />
            </InspectorSection>
          </div>
          <h3 className="text-xs font-semibold text-txt-3">{t("practical.submissions", { count: summary.submissionCount })}</h3>
          <PracticalSubmissions activityId={summary.id} />
        </>
      )}
    </DetailPane>
  );
}
