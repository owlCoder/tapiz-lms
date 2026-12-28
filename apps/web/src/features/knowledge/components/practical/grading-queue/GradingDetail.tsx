import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { practicalService } from "@stative/sdk/knowledge";
import { Button, ExternalLink, StatusBadge } from "@stative/ui";
import { assistantRoutes } from "../../../../../app/routing/routeCatalog";
import { DetailPane } from "../../../../../shared/components/ui/DetailPane";
import { PageLoadingState } from "../../../../../shared/components/ui/skeleton/PageLoadingState";
import { useApiError } from "../../../../../shared/hooks/useApiError";
import { FileStorageNotice } from "../../../../../shared/components/shared/FileStorageNotice";
import { useToast } from "../../../../../shared/hooks/useToast";
import { qk } from "../../../../../shared/queryKeys";
import type { UngradedSubmissionDto } from "../../../models/PracticalActivity";
import { SubmissionRow } from "../practical-activity-detail/SubmissionRow";
import { formatQueueDate, isOverdue } from "./utils";

interface GradingDetailProps {
  item: UngradedSubmissionDto;
  onBack: () => void;
  onGraded: () => void;
}

/** One waiting submission, graded right here. */
export function GradingDetail({ item, onBack, onGraded }: GradingDetailProps) {
  const { t } = useTranslation("knowledge");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const { data: submissions = [], isLoading } = useQuery({
    queryKey: qk.practicalSubmissions(item.activityId),
    queryFn: () => practicalService.getAllSubmissions(item.activityId).then((response) => response.data),
  });
  const submission = submissions.find((entry) => entry.id === item.submissionId) ?? null;

  const downloadMutation = useMutation({
    mutationFn: (fileId: number) => practicalService.getFileDownloadUrl(fileId).then((response) => response.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
    onError: (e) => showToast(resolveApiError(e, t("practical.downloadError")), false),
  });

  return (
    <DetailPane
      title={item.studentName}
      back={{ label: t("banks.backToList"), onBack }}
      meta={(
        <>
          {isOverdue(item.deadline) && <StatusBadge variant="danger" label={t("gradingQueue.overdue")} />}
          <span>{item.activityTitle}</span>
          <span>{item.subjectName}</span>
          <span>{t("gradingQueue.submittedAt", { date: formatQueueDate(item.submittedAt) })}</span>
          <span>{item.deadline ? t("gradingQueue.deadline", { date: formatQueueDate(item.deadline) }) : t("gradingQueue.noDeadline")}</span>
        </>
      )}
      actions={(
        <Button size="sm" variant="secondary" icon={<ExternalLink size={15} />} onClick={() => navigate(`${assistantRoutes.practical}?subjectId=${item.subjectId}&activityId=${item.activityId}`)}>
          {t("gradingQueue.openTask")}
        </Button>
      )}
    >
      {submission && submission.files.length > 0 && <FileStorageNotice />}
      {isLoading ? <PageLoadingState /> : submission && (
        <ul>
          <SubmissionRow
            submission={submission}
            isGrading
            onStartGrade={() => {}}
            onCancelGrade={onBack}
            onGraded={() => {
              queryClient.invalidateQueries({ queryKey: qk.practicalSubmissions(item.activityId) });
              queryClient.invalidateQueries({ queryKey: qk.gradingQueue() });
              onGraded();
            }}
            onDownloadFile={(fileId) => downloadMutation.mutate(fileId)}
          />
        </ul>
      )}
    </DetailPane>
  );
}
