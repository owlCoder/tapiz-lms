import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { practicalService } from "@stative/sdk/knowledge";
import { Button, ConfirmDialog, Download, FileDropzone, FileText, Trash } from "@stative/ui";
import { useApiError } from "../../../../../shared/hooks/useApiError";
import { useFileStorageOff } from "../../../../../shared/hooks/useFileStorageOff";
import { useStorageErrorText } from "../../../../../shared/hooks/useStorageErrorText";
import { FileStorageNotice } from "../../../../../shared/components/shared/FileStorageNotice";
import { useToast } from "../../../../../shared/hooks/useToast";
import { qk } from "../../../../../shared/queryKeys";
import { PostEditor } from "../../../../posts/components/PostEditor";
import type { PracticalActivityDetailDto } from "../../../models/PracticalActivity";
import { formatBytes, isJsonContent } from "./utils";

interface PracticalTaskProps {
  activity: PracticalActivityDetailDto;
  subjectId: number;
}

/** What students have to do, and the files they get for it. */
export function PracticalTask({ activity, subjectId }: PracticalTaskProps) {
  const { t } = useTranslation("knowledge");
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const storageOff = useFileStorageOff();
  const storageErrorText = useStorageErrorText();
  const [confirmDeleteAttId, setConfirmDeleteAttId] = useState<number | null>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: qk.practicalActivity(activity.id) });
    queryClient.invalidateQueries({ queryKey: qk.practicalActivities(subjectId) });
  };

  const uploadMutation = useMutation({
    mutationFn: (file: File) => practicalService.uploadAttachment(activity.id, file),
    onSuccess: refresh,
    onError: async (e) => showToast(await storageErrorText(e, t("practical.uploadError")), false),
  });

  const deleteMutation = useMutation({
    mutationFn: (attachmentId: number) => practicalService.deleteAttachment(activity.id, attachmentId),
    onSuccess: () => {
      refresh();
      setConfirmDeleteAttId(null);
    },
  });

  const downloadMutation = useMutation({
    mutationFn: (attachmentId: number) =>
      practicalService.getAttachmentDownloadUrl(attachmentId).then((response) => response.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
    onError: (e) => showToast(resolveApiError(e, t("practical.downloadError")), false),
  });

  return (
    <div className="space-y-3">
      {activity.description &&
        (isJsonContent(activity.description) ? (
          <PostEditor content={activity.description} onChange={() => {}} readOnly />
        ) : (
          <p className="text-sm whitespace-pre-wrap text-txt-2">{activity.description}</p>
        ))}

      <FileStorageNotice />
      <p className="text-xs font-semibold text-txt-3">{t("practical.taskFiles", { count: activity.attachments.length })}</p>
      {activity.attachments.length > 0 && (
        <ul className="overflow-hidden rounded-xl border border-border">
          {activity.attachments.map((attachment) => (
            <li key={attachment.id} className="flex items-center gap-2 border-t border-border px-3 py-2 first:border-t-0">
              <FileText size={15} className="shrink-0 text-txt-4" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-txt-1">{attachment.fileName}</span>
                <span className="block text-xs text-txt-4">{formatBytes(attachment.size)}</span>
              </span>
              <Button
                size="sm"
                variant="ghost"
                icon={<Download size={15} />}
                loading={downloadMutation.isPending}
                disabled={storageOff}
                onClick={() => downloadMutation.mutate(attachment.id)}
                title={t("practical.downloadTitle")}
                aria-label={`${t("practical.downloadTitle")}: ${attachment.fileName}`}
              />
              <Button
                size="sm"
                variant="ghost"
                icon={<Trash size={15} />}
                disabled={storageOff}
                onClick={() => setConfirmDeleteAttId(attachment.id)}
                title={t("practical.deleteFileTitle")}
                aria-label={`${t("practical.deleteFileTitle")}: ${attachment.fileName}`}
              />
            </li>
          ))}
        </ul>
      )}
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

      {confirmDeleteAttId !== null && (
        <ConfirmDialog
          title={t("practical.deleteFileConfirmTitle")}
          description={t("practical.deleteFileConfirmDesc")}
          confirmLabel={t("practical.delete")}
          danger
          icon={<Trash size={20} className="text-warn" />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(confirmDeleteAttId)}
          onCancel={() => setConfirmDeleteAttId(null)}
        />
      )}
    </div>
  );
}
