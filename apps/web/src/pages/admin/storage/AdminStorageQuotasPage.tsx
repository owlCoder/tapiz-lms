import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog, HardDrive, Plus, Trash } from "@tapizlabs/ui";
import { AdminSearchInput, InfoBanner } from "../../../features/admin";
import { SectionHeader } from "../../../features/dashboard";
import { useStorageQuotas, StorageQuotasTable, StorageQuotaEditPanel } from "../../../features/storage-admin";
import type { StorageQuotaDto } from "../../../features/storage-admin";

export default function AdminStorageQuotasPage() {
  const { t } = useTranslation("storageAdmin");
  const [scopePrefix, setScopePrefix] = useState("");
  const { quotas, setQuota, removeQuota } = useStorageQuotas(scopePrefix);
  const [editing, setEditing] = useState<StorageQuotaDto | { scope: string } | null>(null);
  const [removeTarget, setRemoveTarget] = useState<StorageQuotaDto | null>(null);

  const handleSave = (scope: string, limitGb: string, softThresholdPct: string) => {
    const limitBytes = Number(limitGb) * 1024 * 1024 * 1024;
    setQuota.mutate(
      { scope, payload: { limitBytes: Math.round(limitBytes), softThresholdPct: Number(softThresholdPct) || undefined } },
      { onSuccess: () => setEditing(null) },
    );
  };

  return (
    <>
      <div className="min-w-0 space-y-5">
        <PageHeader
          icon={<HardDrive size={18} />}
          title={t("quotas.title")}
          subtitle={t("quotas.subtitle", { count: quotas.data?.length ?? 0 })}
          actions={
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => setEditing({ scope: "" })}>
              {t("quotas.actions.add")}
            </Button>
          }
          aside={<InfoBanner text={t("quotas.info")} />}
        />

        <section>
          <SectionHeader num="01" title={t("quotas.listSection")} />
          <div className="mt-4 mb-4 max-w-full sm:max-w-95">
            <AdminSearchInput
              value={scopePrefix}
              onChange={setScopePrefix}
              placeholder={t("quotas.scopeFilterPlaceholder")}
              width={380}
            />
          </div>
          <StorageQuotasTable
            quotas={quotas.data ?? []}
            isLoading={quotas.isLoading}
            onEdit={setEditing}
            onRemove={setRemoveTarget}
          />
        </section>
      </div>

      {/* Mounted per quota: the panel seeds its form in `useState` initializers, which run once
          per instance. A single long-lived instance kept showing the previously edited quota's
          limit and threshold, and saving wrote those onto the newly opened scope. */}
      {editing && (
        <StorageQuotaEditPanel
          key={editing.scope}
          quota={editing}
          isSaving={setQuota.isPending}
          isError={setQuota.isError}
          onClose={() => setEditing(null)}
          onSave={handleSave}
        />
      )}

      {removeTarget && (
        <ConfirmDialog
          title={t("quotas.confirm.removeTitle", { scope: removeTarget.scope })}
          description={t("quotas.confirm.removeDesc")}
          confirmLabel={t("shared.remove")}
          danger
          icon={<Trash size={16} />}
          loading={removeQuota.isPending}
          onConfirm={() => removeQuota.mutate(removeTarget.scope, { onSuccess: () => setRemoveTarget(null) })}
          onCancel={() => setRemoveTarget(null)}
        />
      )}
    </>
  );
}
