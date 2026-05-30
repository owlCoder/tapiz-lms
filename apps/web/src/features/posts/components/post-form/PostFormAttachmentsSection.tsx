import type { ChangeEvent, RefObject } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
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
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFileSelect: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
  onDeleteAttachment: (attachmentId: number) => Promise<void>;
  onDownloadAttachment: (attachmentId: number) => Promise<void>;
  onRemovePendingFile: (index: number) => void;
  onOpenFilePicker: () => void;
}

export function PostFormAttachmentsSection({
  isEdit,
  attachments,
  pendingFiles,
  uploadingFile,
  deletingId,
  fileInputRef,
  onFileSelect,
  onDeleteAttachment,
  onDownloadAttachment,
  onRemovePendingFile,
  onOpenFilePicker,
}: PostFormAttachmentsSectionProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className={POST_LABEL_CLASSNAME}>{t("posts.attachmentsLabel")}</label>
        <Button
          variant="muted-primary"
          size="xs"
          icon={uploadingFile ? undefined : <Icon.Plus size={12} />}
          loading={uploadingFile}
          onClick={onOpenFilePicker}
        >
          {uploadingFile ? t("posts.uploading") : t("posts.addFile")}
        </Button>
      </div>

      <input ref={fileInputRef} type="file" accept={ALLOWED_ACCEPT} className="hidden" onChange={onFileSelect} />

      {isEdit ? (
        attachments.length > 0 ? (
          <PostAttachmentList
            attachments={attachments}
            onDownload={onDownloadAttachment}
            onDelete={onDeleteAttachment}
            deletingId={deletingId}
          />
        ) : (
          <p className="text-xs text-[var(--color-txt-4)]">{t("posts.noAttachments")}</p>
        )
      ) : pendingFiles.length > 0 ? (
        <PendingPostFileList files={pendingFiles} onRemove={onRemovePendingFile} />
      ) : (
        <p className="text-xs text-[var(--color-txt-4)]">{t("posts.noAttachments")}</p>
      )}
    </div>
  );
}

