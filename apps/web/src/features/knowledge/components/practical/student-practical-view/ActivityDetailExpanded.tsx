import { useState } from "react";
import { PageLoadingState } from "../../../../../shared/components/ui/skeleton/PageLoadingState";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { qk } from "../../../../../shared/queryKeys";
import { practicalService } from "@stative/sdk/knowledge";
import { useToast } from "../../../../../shared/hooks/useToast";
import { useApiError } from "../../../../../shared/hooks/useApiError";
import { useFileStorageOff } from "../../../../../shared/hooks/useFileStorageOff";
import { useStorageErrorText } from "../../../../../shared/hooks/useStorageErrorText";
import { FileStorageNotice } from "../../../../../shared/components/shared/FileStorageNotice";
import { Button, EmptyState } from "@stative/ui";
import { ConfirmDialog } from "@stative/ui";
import { FileDropzone } from "@stative/ui";
import { InfoBanner } from "@stative/ui";
import { PostEditor } from "../../../../posts/components/PostEditor";
import * as Icon from "@stative/ui";
import { formatBytes, isJsonContent } from "./utils";

interface ActivityDetailExpandedProps {
  activityId: number;
  uploadOpen: boolean;
}

export function ActivityDetailExpanded({ activityId, uploadOpen }: ActivityDetailExpandedProps) {
  const { t } = useTranslation("knowledge");
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const storageOff = useFileStorageOff();
  const storageErrorText = useStorageErrorText();
  const [confirmDeleteFileId, setConfirmDeleteFileId] = useState<number | null>(null);

  const { data: activity, isLoading: activityLoading } = useQuery({
    queryKey: qk.practicalActivity(activityId),
    queryFn: () => practicalService.get(activityId).then((response) => response.data),
  });

  const { data: submission, isLoading: submissionLoading } = useQuery({
    queryKey: qk.mySubmission(activityId),
    queryFn: () => practicalService.getMySubmission(activityId).then((response) => response.data),
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => practicalService.uploadFile(activityId, file),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.mySubmission(activityId) }),
    onError: async (e) => showToast(await storageErrorText(e, t("practical.uploadError")), false),
  });

  const deleteMutation = useMutation({
    mutationFn: (fileId: number) => practicalService.deleteFile(activityId, fileId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.mySubmission(activityId) });
      setConfirmDeleteFileId(null);
    },
  });

  const downloadAttachmentMutation = useMutation({
    mutationFn: (attachmentId: number) =>
      practicalService.getAttachmentDownloadUrl(attachmentId).then((response) => response.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
    onError: (e) => showToast(resolveApiError(e, t("practical.downloadError")), false),
  });

  const downloadFileMutation = useMutation({
    mutationFn: (fileId: number) => practicalService.getFileDownloadUrl(fileId).then((response) => response.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
    onError: (e) => showToast(resolveApiError(e, t("practical.downloadError")), false),
  });

  if (activityLoading || submissionLoading) {
    return <PageLoadingState />;
  }

  if (!activity) return null;

  return (
    <div className="divide-y divide-(--tapiz-card-border) border-t border-(--tapiz-card-border) px-4">
      <FileStorageNotice className="my-3" />
      {activity.description && (
        <div className="py-4">
          <p className="mb-1 text-xs font-semibold text-txt-3">{t("practical.taskDescription")}</p>
          {isJsonContent(activity.description) ? (
            <PostEditor content={activity.description} onChange={() => {}} readOnly />
          ) : (
            <p className="whitespace-pre-wrap text-sm text-txt-2">{activity.description}</p>
          )}
        </div>
      )}

      {activity.attachments.length > 0 && (
        <div className="py-4">
          <p className="mb-2 text-xs font-semibold text-txt-3">{t("practical.taskFiles", { count: activity.attachments.length })}</p>
          <div className="space-y-1">
            {activity.attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center justify-between rounded-xl border border-border/60 bg-ink-100/70 px-3 py-2.5 transition-colors hover:border-border-hi hover:bg-ink-300/70"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon.FileText size={14} className="shrink-0 text-txt-4" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-txt-1">{attachment.fileName}</p>
                    <p className="text-xs text-txt-4">{formatBytes(attachment.size)}</p>
                  </div>
                </div>
                <Button
                  size="xs"
                  variant="ghost"
                  icon={<Icon.Download size={12} />}
                  loading={downloadAttachmentMutation.isPending}
                  disabled={storageOff}
                  onClick={() => downloadAttachmentMutation.mutate(attachment.id)}
                  title={t("practical.downloadTitle")}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="-mx-4 bg-(--tapiz-selected-soft) px-4 py-4">
        <p className="mb-2 text-xs font-semibold text-txt-3">{t("practical.yourSubmission")}</p>

        {uploadOpen && (
          <div className="mb-3 space-y-2">
            <InfoBanner text={t("practical.antiCheatBanner")} variant="info" />
            <FileDropzone
              dropzoneSize="compact"
              title={t("practical.dropzoneTitle")}
              dragActiveTitle={t("practical.dropzoneDragActive")}
              description={t("practical.dropzoneDescription")}
              actionLabel={t("practical.addFile")}
              disabled={uploadMutation.isPending || storageOff}
              onFilesSelected={(files) => {
                const file = files[0];
                if (file) uploadMutation.mutate(file);
              }}
            />
          </div>
        )}

        {!submission || submission.files.length === 0 ? (
          <EmptyState
            size="inline"
            surface={false}
            icon={<Icon.FileText size={18} />}
            title={uploadOpen ? t("practical.noFilesSubmitted") : t("practical.submissionClosed")}
          />
        ) : (
          <div className="space-y-1">
            {submission.files.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between rounded-xl border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-3 py-2.5 transition-colors hover:border-border-hi"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon.FileText size={14} className="shrink-0 text-txt-4" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-txt-1">{file.fileName}</p>
                    <p className="text-xs text-txt-4">{formatBytes(file.size)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={<Icon.Download size={12} />}
                    loading={downloadFileMutation.isPending}
                    disabled={storageOff}
                    onClick={() => downloadFileMutation.mutate(file.id)}
                    title={t("practical.downloadTitle")}
                  />
                  {uploadOpen && (
                    <Button
                      size="xs"
                      variant="outline-danger"
                      icon={<Icon.Trash size={12} />}
                      disabled={storageOff}
                      onClick={() => setConfirmDeleteFileId(file.id)}
                      title={t("practical.deleteFileTitle")}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {submission && submission.score !== null && (
          <div className="mt-3 rounded-lg border border-good/35 bg-good/5 px-3 py-2">
            <p className="text-xs font-semibold text-good">{t("practical.gradeScore", { score: submission.score })}</p>
            {submission.comment && <p className="mt-0.5 text-xs text-txt-2">{submission.comment}</p>}
          </div>
        )}
      </div>

      {confirmDeleteFileId !== null && (
        <ConfirmDialog
          title={t("practical.studentDeleteFileTitle")}
          description={t("practical.studentDeleteFileConfirmDesc")}
          confirmLabel={t("practical.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(confirmDeleteFileId)}
          onCancel={() => setConfirmDeleteFileId(null)}
        />
      )}
    </div>
  );
}
