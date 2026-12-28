import { BaseModal, Button, Check, FormError, Layers, X } from "@stative/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useFileStorageOff } from "../../../../shared/hooks/useFileStorageOff";
import { MaterialFormAttachmentsSection } from "./MaterialFormAttachmentsSection";
import { MaterialFormFields } from "./MaterialFormFields";
import { MaterialSchedulePanel } from "./MaterialSchedulePanel";
import type { MaterialFormProps } from "./types";
import { useMaterialFormManager } from "./useMaterialFormManager";

export function MaterialFormDialog({ subjectId, material, onDone, onCancel, invalidateKey, folderSuggestions = [] }: MaterialFormProps) {
  const { t } = useNamespace("subjects");
  const manager = useMaterialFormManager({ subjectId, material, onDone, invalidateKey });
  const storageOff = useFileStorageOff();

  return (
    <BaseModal
      isOpen
      onClose={onCancel}
      size="2xl"
      closeOnBackdrop={false}
      icon={<Layers size={18} />}
      title={manager.isEdit ? t("materials.formTitleEdit") : t("materials.formTitleNew")}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onCancel} disabled={manager.savePending}>{t("posts.cancel")}</Button>
          <Button variant="primary" icon={<Check size={15} />} loading={manager.savePending} onClick={manager.handleSave}>
            {manager.isEdit ? t("materials.saveChanges") : t("materials.createMaterial")}
          </Button>
        </>
      )}
    >
      <div className="grid gap-5 text-left lg:grid-cols-2">
        <div className="space-y-4">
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
        </div>
        <div className="space-y-4">
          <MaterialFormAttachmentsSection
            isEdit={manager.isEdit}
            attachments={manager.attachments}
            pendingFiles={manager.pendingFiles}
            uploadingFile={manager.uploadingFile}
            deletingId={manager.deletingId}
            storageOff={storageOff}
            onAddFiles={manager.addFiles}
            onDeleteAttachment={manager.handleDeleteAttachment}
            onDownloadAttachment={manager.handleDownload}
            onRemovePendingFile={manager.removePendingFile}
          />
          <MaterialSchedulePanel
            publishAt={manager.publishAt}
            setPublishAt={manager.setPublishAt}
            expiresAt={manager.expiresAt}
            setExpiresAt={manager.setExpiresAt}
            notifyOnPublish={manager.notifyOnPublish}
            setNotifyOnPublish={manager.setNotifyOnPublish}
            onClear={manager.clearSchedule}
          />
        </div>
        <div className="lg:col-span-2">
          <FormError message={manager.error} />
        </div>
      </div>
    </BaseModal>
  );
}
