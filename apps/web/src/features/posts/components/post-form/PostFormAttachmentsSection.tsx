import { useTranslation } from "react-i18next";
import { FileDropzone } from "@stative/ui";
import type { PostAttachmentDto } from "../../models/PostAttachmentDto";
import { PostAttachmentList } from "../PostAttachmentList";
import { FileStorageNotice } from "../../../../shared/components/shared/FileStorageNotice";
import { ALLOWED_ACCEPT, POST_LABEL_CLASSNAME } from "./constants";
import { PendingPostFileList } from "./PendingPostFileList";

interface PostFormAttachmentsSectionProps {
  isEdit: boolean;
  attachments: PostAttachmentDto[];
  pendingFiles: File[];
  uploadingFile: boolean;
  deletingId: number | null;
  storageOff: boolean;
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
  storageOff,
  onFilesSelected,
  onDeleteAttachment,
  onDownloadAttachment,
  onRemovePendingFile,
}: PostFormAttachmentsSectionProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex flex-col gap-2">
      <span className={POST_LABEL_CLASSNAME}>{t("posts.attachmentsLabel")}</span>
      <FileStorageNotice />

      <FileDropzone
        title={t("posts.dropzoneTitle")}
        dragActiveTitle={t("posts.dropzoneDragActive")}
        description={t("posts.dropzoneDescription")}
        actionLabel={uploadingFile ? t("posts.uploading") : t("posts.addFile")}
        accept={ALLOWED_ACCEPT}
        disabled={uploadingFile || storageOff}
        onFilesSelected={onFilesSelected}
      />

      {isEdit ? (
        <PostAttachmentList
          attachments={attachments}
          onDownload={onDownloadAttachment}
          onDelete={onDeleteAttachment}
          deletingId={deletingId}
          disabled={storageOff}
        />
      ) : (
        <PendingPostFileList files={pendingFiles} onRemove={onRemovePendingFile} />
      )}
    </div>
  );
}
