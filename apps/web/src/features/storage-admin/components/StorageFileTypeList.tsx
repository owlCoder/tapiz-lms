import { FileText } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import type { StorageFileTypePolicyDto } from "../models/storageAdminModels";
import { StorageFileTypeRow } from "./StorageFileTypeRow";
import { StoragePanel } from "./StoragePanel";

interface StorageFileTypeListProps {
  policies: StorageFileTypePolicyDto[];
  loading: boolean;
  failed: boolean;
  /** The button that adds one. */
  action?: ReactNode;
  onEdit: (policy: StorageFileTypePolicyDto) => void;
  onRemove: (policy: StorageFileTypePolicyDto) => void;
}

export function StorageFileTypeList({ policies, loading, failed, action, onEdit, onRemove }: StorageFileTypeListProps) {
  const { t } = useTranslation("storageAdmin");

  return (
    <StoragePanel
      title={t("fileTypes.listSection")}
      icon={<FileText size={16} />}
      count={policies.length}
      help="types"
      action={action}
      loading={loading}
      failed={failed}
      empty={policies.length === 0}
      emptyTitle={t("fileTypes.empty")}
      emptyHint={t("fileTypes.emptyHint")}
    >
      {policies.map((policy) => (
        <StorageFileTypeRow key={policy.scopePrefix || "global"} policy={policy} onEdit={onEdit} onRemove={onRemove} />
      ))}
    </StoragePanel>
  );
}
