import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Button, InfoBanner, Plus, SegmentedTabs } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../shared/hooks/useToast";
import {
  ResourceForm,
  ResourcesTable,
  DeleteResourceDialog,
  PendingApprovalsPanel,
  useResources,
  useDeleteResource,
} from "../../features/resourceBooking";
import type { ResourceDto } from "@tapizlabs/sdk/resource-booking";

type Tab = "inventory" | "approvals";

export default function FMResourcesPage() {
  const { t } = useTranslation("resourceBooking");
  const { showToast } = useToast();

  const [tab, setTab] = useState<Tab>("inventory");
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
        icon={<Icon.Server size={20} />}
        action={tab === "inventory" ? (
          <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowCreate(true)}>
            {t("inventoryPage.newResource")}
          </Button>
        ) : undefined}
        aside={<InfoBanner text={t("inventoryPage.info")} />}
      />

      <SegmentedTabs
        items={[
          { id: "inventory", label: t("inventoryPage.tabInventory") },
          { id: "approvals", label: t("approval.title") },
        ]}
        activeId={tab}
        onChange={(id) => setTab(id as Tab)}
      />

      {tab === "inventory" && (
        <ResourcesTable
          resources={resources}
          isLoading={isLoading}
          onEdit={setEditTarget}
          onDelete={setDeleteTarget}
        />
      )}

      {tab === "approvals" && <PendingApprovalsPanel />}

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
