import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog, History, Plus, Trash } from "@stative/ui";
import {
  StorageFileTypeDialog,
  StorageFileTypeList,
  StorageHistoryDialog,
  StorageQuotaDialog,
  StorageQuotaList,
  useStorageFileTypes,
  useStorageQuotas,
} from "../../../features/storage-admin";
import type { StorageFileTypePolicyDto, StorageQuotaDto } from "../../../features/storage-admin";
import { ListSearchInput } from "../../../shared/components/ui/ListSearchInput";
import { FileStorageNotice } from "../../../shared/components/shared/FileStorageNotice";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";

export default function AdminStorageRulesPage() {
  const { t } = useTranslation("storageAdmin");
  const [scopePrefix, setScopePrefix] = useState("");
  const { quotas, setQuota, removeQuota } = useStorageQuotas(scopePrefix);
  const [editing, setEditing] = useState<StorageQuotaDto | { scope: string } | null>(null);
  const [removeTarget, setRemoveTarget] = useState<StorageQuotaDto | null>(null);
  const { policies, setPolicy, removePolicy } = useStorageFileTypes();
  const [editingPolicy, setEditingPolicy] = useState<StorageFileTypePolicyDto | { scopePrefix: string } | null>(null);
  const [removePolicyTarget, setRemovePolicyTarget] = useState<StorageFileTypePolicyDto | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const handleSave = (scope: string, limitGb: string, softThresholdPct: string) => {
    const limitBytes = Math.round(Number(limitGb) * 1024 * 1024 * 1024);
    setQuota.mutate(
      { scope, payload: { limitBytes, softThresholdPct: Number(softThresholdPct) || undefined } },
      { onSuccess: () => setEditing(null) },
    );
  };

  const savePolicy = (scope: string, allowedExt: string[], allowedMime: string[]) => {
    setPolicy.mutate({ scope, payload: { allowedExt, allowedMime } }, { onSuccess: () => setEditingPolicy(null) });
  };

  return (
    <div className="flex min-w-0 flex-col gap-3 pb-6">
      <ScreenTitle title={t("rules.title")} subtitle={t("rules.subtitle")}>
        <Button variant="secondary" icon={<History size={14} />} onClick={() => setHistoryOpen(true)}>{t("rules.history")}</Button>
        <Button icon={<Plus size={14} />} onClick={() => setEditing({ scope: "" })}>{t("quotas.actions.add")}</Button>
      </ScreenTitle>
      <FileStorageNotice />
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <div data-help="search">
            <ListSearchInput value={scopePrefix} onChange={setScopePrefix} placeholder={t("quotas.scopeFilterPlaceholder")} />
          </div>
          <StorageQuotaList quotas={quotas.data ?? []} loading={quotas.isLoading} failed={quotas.isError} onEdit={setEditing} onRemove={setRemoveTarget} />
          <p className="px-1 text-xs text-txt-3">{t("quotas.info")}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <StorageFileTypeList
            policies={policies.data ?? []}
            loading={policies.isLoading}
            failed={policies.isError}
            action={<Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={() => setEditingPolicy({ scopePrefix: "__new__" })}>{t("fileTypes.actions.addOverride")}</Button>}
            onEdit={setEditingPolicy}
            onRemove={setRemovePolicyTarget}
          />
          <p className="px-1 text-xs text-txt-3">{t("fileTypes.info")}</p>
        </div>
      </div>

      {/* Keyed by scope: the dialog reads the quota into its fields only when it mounts. */}
      {editing && (
        <StorageQuotaDialog
          key={editing.scope}
          quota={editing}
          saving={setQuota.isPending}
          failed={setQuota.isError}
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

      {editingPolicy && (
        <StorageFileTypeDialog
          key={editingPolicy.scopePrefix}
          policy={editingPolicy}
          saving={setPolicy.isPending}
          failed={setPolicy.isError}
          onClose={() => setEditingPolicy(null)}
          onSave={savePolicy}
        />
      )}

      {removePolicyTarget && (
        <ConfirmDialog
          title={t("fileTypes.confirm.removeTitle", { scope: removePolicyTarget.scopePrefix })}
          description={t("fileTypes.confirm.removeDesc")}
          confirmLabel={t("shared.remove")}
          danger
          icon={<Trash size={16} />}
          loading={removePolicy.isPending}
          onConfirm={() => removePolicy.mutate(removePolicyTarget.scopePrefix, { onSuccess: () => setRemovePolicyTarget(null) })}
          onCancel={() => setRemovePolicyTarget(null)}
        />
      )}

      {historyOpen && <StorageHistoryDialog onClose={() => setHistoryOpen(false)} />}
    </div>
  );
}
