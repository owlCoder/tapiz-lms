import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { DocumentNodeDto } from "../../models/DocumentDto";
import type { DocumentTreeActions } from "./documentTreeTypes";
import { ShareNodesIcon } from "./treeIcons";

function PermissionBadge({ permission }: { permission: DocumentNodeDto["permission"] }) {
  const { t } = useTranslation("documents");
  if (permission === "owner") return null;
  return (
    <span className="rounded-lg border border-border/40 bg-ink-100/70 px-1.5 py-0.5 text-[10px] font-medium text-txt-3">
      {permission === "edit" ? t("permission.edit") : t("permission.view")}
    </span>
  );
}

interface Props {
  doc: DocumentNodeDto;
  selected: boolean;
  ownerActions: boolean;
  actions: DocumentTreeActions;
}

export function DocumentRow({ doc, selected, ownerActions, actions }: Props) {
  const { t } = useTranslation("documents");
  const canEdit = doc.permission === "owner" || doc.permission === "edit";
  return (
    <div
      className={`group flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 transition-colors ${
        selected ? "bg-primary-300/12 text-primary-300" : "hover:bg-ink-200/80"
      }`}
      draggable={ownerActions}
      style={selected ? { boxShadow: "inset 2px 0 0 var(--color-primary-300)" } : undefined}
      onDragStart={(event) => {
        if (!ownerActions) return;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("application/tapiz-drag-type", "document");
        event.dataTransfer.setData("application/tapiz-document-id", String(doc.id));
      }}
      onClick={() => actions.onSelect(doc.id)}
    >
      <Icon.FileText size={15} className={selected ? "text-primary-300" : "text-txt-4"} />
      <span className={`flex-1 truncate text-[13px] ${selected ? "font-semibold text-txt-1" : "font-medium text-txt-2"}`}>{doc.title}</span>
      <PermissionBadge permission={doc.permission} />
      <div className="flex items-center gap-0.5 opacity-65 transition-opacity group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
        {ownerActions && actions.onShareDocument && (
          <button type="button" title={t("actions.share")} className="flex h-6 w-6 items-center justify-center rounded-md text-txt-4 transition-colors hover:bg-ink-100 hover:text-primary-300" onClick={() => actions.onShareDocument!(doc)}>
            <ShareNodesIcon />
          </button>
        )}
        {actions.onDownloadDocumentPdf && (
          <button type="button" title={t("pdf.download")} className="flex h-6 w-6 items-center justify-center rounded-md text-txt-4 transition-colors hover:bg-ink-100 hover:text-primary-300" onClick={() => actions.onDownloadDocumentPdf!(doc)}>
            <Icon.Download size={13} />
          </button>
        )}
        {(ownerActions || canEdit) && actions.onRenameDocument && (
          <button type="button" title={t("actions.rename")} className="flex h-6 w-6 items-center justify-center rounded-md text-txt-4 transition-colors hover:bg-ink-100 hover:text-txt-2" onClick={() => actions.onRenameDocument!(doc)}>
            <Icon.Edit size={13} />
          </button>
        )}
        {(ownerActions || canEdit) && actions.onDuplicateDocument && (
          <button type="button" title={t("actions.duplicate")} className="flex h-6 w-6 items-center justify-center rounded-md text-txt-4 transition-colors hover:bg-ink-100 hover:text-txt-2" onClick={() => actions.onDuplicateDocument!(doc)}>
            <Icon.Copy size={13} />
          </button>
        )}
        {ownerActions && actions.onDeleteDocument && (
          <button type="button" title={t("actions.delete")} className="flex h-6 w-6 items-center justify-center rounded-md text-warn transition-colors hover:bg-warn/10" onClick={() => actions.onDeleteDocument!(doc)}>
            <Icon.Trash size={13} />
          </button>
        )}
      </div>
    </div>
  );
}
