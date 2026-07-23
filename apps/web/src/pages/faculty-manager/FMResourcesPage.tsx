import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Button, InfoBanner, Plus } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../shared/hooks/useToast";
import {
  ResourceForm,
  ResourcesTable,
  DeleteResourceDialog,
  useResources,
  useDeleteResource,
} from "../../features/resourceBooking";
import type { ResourceDto } from "@tapizlabs/sdk/resource-booking";

export default function FMResourcesPage() {
  const { t } = useTranslation("resourceBooking");
  const { showToast } = useToast();

  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<ResourceDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResourceDto | null>(null);

  const { data: resources = [], isLoading } = useResources();
  const { mutate: deleteResource, isPending: deleting } = useDeleteResource();

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    deleteResource(deleteTarget.id, {
      onSuccess: () => {
        showToast(t("delete.confirm"), true);
        setDeleteTarget(null);
      },
      onError: () => {
        showToast(t("form.updateError"), false);
        setDeleteTarget(null);
      },
    });
  };

  return (
    <div className="flex w-full flex-col gap-6 px-2 py-6">
      <PageHeader
        title={t("inventoryPage.title")}
        subtitle={t("inventoryPage.subtitle")}
        icon={<Icon.Monitor size={20} />}
        action={(
          <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowCreate(true)}>
            {t("inventoryPage.newResource")}
          </Button>
        )}
        aside={<InfoBanner text={t("inventoryPage.info")} />}
      />

      <ResourcesTable
        resources={resources}
        isLoading={isLoading}
        onEdit={setEditTarget}
        onDelete={setDeleteTarget}
      />

      <ResourceForm
        resource={null}
        isOpen={showCreate}
        onDone={(ok) => {
          setShowCreate(false);
          if (ok) showToast(t("form.save"), true);
        }}
      />

      <ResourceForm
        resource={editTarget}
        isOpen={editTarget != null}
        onDone={(ok) => {
          setEditTarget(null);
          if (ok) showToast(t("form.save"), true);
        }}
      />

      <DeleteResourceDialog
        target={deleteTarget}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
