import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { practicalService } from "@stative/sdk/knowledge";
import { EmptyState, InfoBanner, Users } from "@stative/ui";
import { PageLoadingState } from "../../../../../shared/components/ui/skeleton/PageLoadingState";
import { useApiError } from "../../../../../shared/hooks/useApiError";
import { FileStorageNotice } from "../../../../../shared/components/shared/FileStorageNotice";
import { useToast } from "../../../../../shared/hooks/useToast";
import { qk } from "../../../../../shared/queryKeys";
import { SubmissionRow } from "./SubmissionRow";

/** The handed-in work of one activity, graded in place. */
export function PracticalSubmissions({ activityId }: { activityId: number }) {
  const { t } = useTranslation("knowledge");
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const [gradingId, setGradingId] = useState<number | null>(null);

  const { data: submissions = [], isLoading } = useQuery({
    queryKey: qk.practicalSubmissions(activityId),
    queryFn: () => practicalService.getAllSubmissions(activityId).then((response) => response.data),
  });

  // AntiCheat: files that are byte for byte the same across submissions.
  const { data: duplicateGroups = [] } = useQuery({
    queryKey: qk.practicalDuplicates(activityId),
    queryFn: () => practicalService.getDuplicateGroups(activityId).then((response) => response.data),
    enabled: submissions.length > 0,
  });
  const flagged = new Set(duplicateGroups.flatMap((group) => group.files.map((file) => file.submissionId)));

  const downloadMutation = useMutation({
    mutationFn: (fileId: number) => practicalService.getFileDownloadUrl(fileId).then((response) => response.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
    onError: (e) => showToast(resolveApiError(e, t("practical.downloadError")), false),
  });

  if (isLoading) return <PageLoadingState />;
  if (submissions.length === 0) return <EmptyState size="compact" surface={false} icon={<Users />} title={t("practical.noSubmissions")} description={t("practical.noSubmissionsHint")} />;

  return (
    <div className="space-y-3">
      <FileStorageNotice />
      <InfoBanner text={t("practical.antiCheatBanner")} variant="info" />
      <ul className="space-y-3">
        {submissions.map((submission) => (
          <SubmissionRow
            key={submission.id}
            submission={submission}
            isGrading={gradingId === submission.id}
            isFlagged={flagged.has(submission.id)}
            onStartGrade={() => setGradingId(submission.id)}
            onCancelGrade={() => setGradingId(null)}
            onGraded={() => {
              queryClient.invalidateQueries({ queryKey: qk.practicalSubmissions(activityId) });
              setGradingId(null);
            }}
            onDownloadFile={(fileId) => downloadMutation.mutate(fileId)}
          />
        ))}
      </ul>
    </div>
  );
}
