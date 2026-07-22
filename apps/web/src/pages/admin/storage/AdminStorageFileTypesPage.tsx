import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog, FileText, Plus, Trash } from "@tapizlabs/ui";
import { InfoBanner } from "../../../features/admin";
import { SectionHeader } from "../../../features/dashboard";
import { useStorageFileTypes, StorageFileTypesTable, StorageFileTypeEditPanel } from "../../../features/storage-admin";
import type { StorageFileTypePolicyDto } from "../../../features/storage-admin";

export default function AdminStorageFileTypesPage() {
  const { t } = useTranslation("storageAdmin");
  const { policies, setPolicy, removePolicy } = useStorageFileTypes();
  const [editing, setEditing] = useState<StorageFileTypePolicyDto | { scopePrefix: string } | null>(null);
  const [removeTarget, setRemoveTarget] = useState<StorageFileTypePolicyDto | null>(null);

  const handleSave = (scope: string, allowedExt: string[], allowedMime: string[]) => {
    setPolicy.mutate({ scope, payload: { allowedExt, allowedMime } }, { onSuccess: () => setEditing(null) });
  };

  return (
    <>
      <div className="min-w-0 space-y-5">
        <PageHeader
          icon={<FileText size={18} />}
          title={t("fileTypes.title")}
          subtitle={t("fileTypes.subtitle", { count: policies.data?.length ?? 0 })}
          actions={
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => setEditing({ scopePrefix: "__new__" })}>
              {t("fileTypes.actions.addOverride")}
            </Button>
          }
          aside={<InfoBanner text={t("fileTypes.info")} />}
        />

        <section>
          <SectionHeader num="01" title={t("fileTypes.listSection")} />
          <div className="mt-4">
            <StorageFileTypesTable
              policies={policies.data ?? []}
              isLoading={policies.isLoading}
              onEdit={setEditing}
              onRemove={setRemoveTarget}
            />
          </div>
        </section>
      </div>

      <StorageFileTypeEditPanel
        policy={editing}
        isSaving={setPolicy.isPending}
        isError={setPolicy.isError}
        onClose={() => setEditing(null)}
        onSave={handleSave}
      />

      {removeTarget && (
        <ConfirmDialog
          title={t("fileTypes.confirm.removeTitle", { scope: removeTarget.scopePrefix })}
          description={t("fileTypes.confirm.removeDesc")}
          confirmLabel={t("shared.remove")}
          danger
          icon={<Trash size={16} />}
          loading={removePolicy.isPending}
          onConfirm={() => removePolicy.mutate(removeTarget.scopePrefix, { onSuccess: () => setRemoveTarget(null) })}
          onCancel={() => setRemoveTarget(null)}
        />
      )}
    </>
  );
}
