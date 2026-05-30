import { FormError } from "../../../../shared/components/ui/feedback/FormError";
import { MaterialFormActions } from "./MaterialFormActions";
import { MaterialFormAttachmentsSection } from "./MaterialFormAttachmentsSection";
import { MaterialFormFields } from "./MaterialFormFields";
import { MaterialFormHeader } from "./MaterialFormHeader";
import { useMaterialFormManager } from "./useMaterialFormManager";
import type { MaterialFormProps } from "./types";

export function MaterialForm({
  subjectId,
  material,
  onDone,
  onCancel,
  invalidateKey,
  inline = false,
  folderSuggestions = [],
}: MaterialFormProps) {
  const manager = useMaterialFormManager({
    subjectId,
    material,
    onDone,
    invalidateKey,
  });

  return (
    <div
      className={
        inline
          ? "flex flex-col gap-4 border-t border-[var(--color-border)] bg-[var(--color-ink-300)] p-4"
          : "flex flex-col gap-4 border border-[var(--color-border-hi)] border-t-2 border-t-[var(--color-primary-300)] bg-[var(--color-ink-200)] p-4"
      }
    >
      {!inline && <MaterialFormHeader isEdit={manager.isEdit} />}

      <MaterialFormFields
        title={manager.title}
        description={manager.description}
        folder={manager.folder}
        folderSuggestions={folderSuggestions}
        onTitleChange={(value) => {
          manager.setTitle(value);
          manager.setError(null);
        }}
        onDescriptionChange={manager.setDescription}
        onFolderChange={manager.setFolder}
      />

      <MaterialFormAttachmentsSection
        isEdit={manager.isEdit}
        attachments={manager.attachments}
        pendingFiles={manager.pendingFiles}
        uploadingFile={manager.uploadingFile}
        deletingId={manager.deletingId}
        fileInputRef={manager.fileInputRef}
        onFileSelect={manager.handleFileSelect}
        onDeleteAttachment={manager.handleDeleteAttachment}
        onDownloadAttachment={manager.handleDownload}
        onRemovePendingFile={manager.removePendingFile}
        onOpenFilePicker={manager.openFilePicker}
      />

      <FormError message={manager.error} />

      <MaterialFormActions
        isEdit={manager.isEdit}
        savePending={manager.savePending}
        onSave={manager.handleSave}
        onCancel={onCancel}
      />
    </div>
  );
}

