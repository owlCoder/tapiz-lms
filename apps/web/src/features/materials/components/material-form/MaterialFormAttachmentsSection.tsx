import type { ChangeEvent, RefObject } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { MaterialAttachmentList } from "../MaterialAttachmentList";
import { ALLOWED_ACCEPT, MATERIAL_LABEL_CLASSNAME } from "./constants";
import { PendingFileList } from "./PendingFileList";
import type { MaterialAttachmentDto } from "../../models/MaterialAttachmentDto";

interface MaterialFormAttachmentsSectionProps {
  isEdit: boolean;
  attachments: MaterialAttachmentDto[];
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

export function MaterialFormAttachmentsSection({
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
}: MaterialFormAttachmentsSectionProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className={MATERIAL_LABEL_CLASSNAME}>{t("materials.labelFiles")}</label>
        <Button
          variant="muted-primary"
          size="xs"
          icon={uploadingFile ? undefined : <Icon.Plus size={12} />}
          loading={uploadingFile}
          onClick={onOpenFilePicker}
        >
          {uploadingFile ? t("materials.uploading") : t("materials.addFile")}
        </Button>
      </div>

      <input ref={fileInputRef} type="file" accept={ALLOWED_ACCEPT} className="hidden" onChange={onFileSelect} />

      {isEdit ? (
        attachments.length > 0 ? (
          <MaterialAttachmentList
            attachments={attachments}
            onDownload={onDownloadAttachment}
            onDelete={onDeleteAttachment}
            deletingId={deletingId}
          />
        ) : (
          <p className="text-xs text-[var(--color-txt-4)]">{t("materials.noFiles")}</p>
        )
      ) : pendingFiles.length > 0 ? (
        <PendingFileList files={pendingFiles} onRemove={onRemovePendingFile} />
      ) : (
        <p className="text-xs text-[var(--color-txt-4)]">{t("materials.noFiles")}</p>
      )}
    </div>
  );
}
