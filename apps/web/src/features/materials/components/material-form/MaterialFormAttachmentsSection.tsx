import { FileDropzone } from "@stative/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { FileStorageNotice } from "../../../../shared/components/shared/FileStorageNotice";
import type { MaterialAttachmentDto } from "../../models/MaterialAttachmentDto";
import { MaterialAttachmentList } from "../MaterialAttachmentList";
import { MaterialFileRow } from "../MaterialFileRow";
import { ALLOWED_ACCEPT } from "./constants";

interface MaterialFormAttachmentsSectionProps {
  isEdit: boolean;
  attachments: MaterialAttachmentDto[];
  pendingFiles: File[];
  uploadingFile: boolean;
  deletingId: number | null;
  storageOff: boolean;
  onAddFiles: (files: File[]) => Promise<void>;
  onDeleteAttachment: (attachmentId: number) => Promise<void>;
  onDownloadAttachment: (attachmentId: number) => Promise<void>;
  onRemovePendingFile: (index: number) => void;
}

export function MaterialFormAttachmentsSection({
  isEdit,
  attachments,
  pendingFiles,
  uploadingFile,
  deletingId,
  storageOff,
  onAddFiles,
  onDeleteAttachment,
  onDownloadAttachment,
  onRemovePendingFile,
}: MaterialFormAttachmentsSectionProps) {
  const { t } = useNamespace("subjects");

  return (
    <div className="space-y-2">
      <span className="label">{t("materials.labelFiles")}</span>
      <FileStorageNotice />
      <FileDropzone
        multiple
        accept={ALLOWED_ACCEPT}
        disabled={uploadingFile || storageOff}
        title={uploadingFile ? t("materials.uploading") : t("materials.dropTitle")}
        description={t("materials.allowedFormats")}
        actionLabel={t("materials.addFile")}
        onFilesSelected={(files) => void onAddFiles(Array.from(files))}
      />

      {isEdit ? (
        <MaterialAttachmentList attachments={attachments} onDownload={onDownloadAttachment} onDelete={onDeleteAttachment} deletingId={deletingId} disabled={storageOff} />
      ) : pendingFiles.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {pendingFiles.map((file, index) => (
            <MaterialFileRow key={`${file.name}-${index}`} name={file.name} size={file.size} onRemove={() => onRemovePendingFile(index)} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
