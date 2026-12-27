import { ActionMenu, Edit, Ellipsis, Trash } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { StorageFileTypePolicyDto } from "../models/storageAdminModels";

interface StorageFileTypeRowProps {
  policy: StorageFileTypePolicyDto;
  onEdit: (policy: StorageFileTypePolicyDto) => void;
  onRemove: (policy: StorageFileTypePolicyDto) => void;
}

export function StorageFileTypeRow({ policy, onEdit, onRemove }: StorageFileTypeRowProps) {
  const { t } = useTranslation("storageAdmin");
  const isGlobal = policy.scopePrefix === "" || policy.scopePrefix === "global";
  const name = isGlobal ? t("fileTypes.globalLabel") : policy.scopePrefix;

  return (
    <li className="flex items-start gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-sm font-semibold text-txt-1 [overflow-wrap:anywhere]">{name}</p>
        <ul className="flex flex-wrap gap-1">
          {policy.allowedExt.map((ext) => (
            <li key={ext} className="rounded bg-(--tapiz-bg-surface-muted) px-2 py-0.5 font-mono text-2xs text-txt-2">.{ext}</li>
          ))}
        </ul>
        <p className="text-xs text-txt-4">{t("fileTypes.setBy", { name: policy.setBy })}</p>
      </div>
      <ActionMenu
        buttonIconOnly
        buttonVariant="ghost"
        icon={<Ellipsis size={16} />}
        label={t("shared.actionsFor", { name })}
        items={[
          { key: "edit", label: t("shared.edit"), icon: <Edit size={14} />, onSelect: () => onEdit(policy) },
          ...(isGlobal
            ? []
            : [{ key: "remove", label: t("shared.remove"), icon: <Trash size={14} />, danger: true, onSelect: () => onRemove(policy) }]),
        ]}
      />
    </li>
  );
}
