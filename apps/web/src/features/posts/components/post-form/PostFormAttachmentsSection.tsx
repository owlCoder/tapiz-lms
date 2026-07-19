import { useTranslation } from "react-i18next";
import { FileDropzone } from "@tapizlabs/ui";
import type { PostAttachmentDto } from "../../models/PostAttachmentDto";
import { PostAttachmentList } from "../PostAttachmentList";
import { ALLOWED_ACCEPT, POST_LABEL_CLASSNAME } from "./constants";
import { PendingPostFileList } from "./PendingPostFileList";

interface PostFormAttachmentsSectionProps {
  isEdit: boolean;
  attachments: PostAttachmentDto[];
  pendingFiles: File[];
  uploadingFile: boolean;
  deletingId: number | null;
  onFilesSelected: (files: FileList) => void;
  onDeleteAttachment: (attachmentId: number) => Promise<void>;
  onDownloadAttachment: (attachmentId: number) => Promise<void>;
  onRemovePendingFile: (index: number) => void;
}

export function PostFormAttachmentsSection({
  isEdit,
  attachments,
  pendingFiles,
  uploadingFile,
  deletingId,
  onFilesSelected,
  onDeleteAttachment,
  onDownloadAttachment,
  onRemovePendingFile,
}: PostFormAttachmentsSectionProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex flex-col gap-2">
      <label className={POST_LABEL_CLASSNAME}>{t("posts.attachmentsLabel")}</label>

      <FileDropzone
        title={t("posts.dropzoneTitle")}
        dragActiveTitle={t("posts.dropzoneDragActive")}
        description={t("posts.dropzoneDescription")}
        actionLabel={uploadingFile ? t("posts.uploading") : t("posts.addFile")}
        accept={ALLOWED_ACCEPT}
        disabled={uploadingFile}
        onFilesSelected={onFilesSelected}
      />

      {isEdit ? (
        attachments.length > 0 ? (
          <PostAttachmentList
            attachments={attachments}
            onDownload={onDownloadAttachment}
            onDelete={onDeleteAttachment}
            deletingId={deletingId}
          />
        ) : (
          <p className="text-xs text-txt-4">{t("posts.noAttachments")}</p>
        )
      ) : pendingFiles.length > 0 ? (
        <PendingPostFileList files={pendingFiles} onRemove={onRemovePendingFile} />
      ) : (
        <p className="text-xs text-txt-4">{t("posts.noAttachments")}</p>
      )}
    </div>
  );
}


