import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { DocumentNodeDto } from "../../models/DocumentDto";
import type { DocumentTreeActions } from "./documentTreeTypes";
import { ShareNodesIcon } from "./treeIcons";

function PermissionBadge({ permission }: { permission: DocumentNodeDto["permission"] }) {
  const { t } = useTranslation("documents");
  if (permission === "owner") return null;
  return (
    <span className="text-[10px] px-1.5 py-0.5 rounded"
      style={{ background: "var(--color-ink-100)", color: "var(--color-txt-4)" }}>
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
      className="flex items-center gap-2 px-2 py-1.5 cursor-pointer rounded-sm transition-colors"
      draggable={ownerActions}
      style={{
        background: selected ? "color-mix(in srgb, var(--color-primary-300) 12%, transparent)" : "transparent",
        boxShadow: selected ? "inset 2px 0 0 var(--color-primary-300)" : "none",
      }}
      onDragStart={(event) => {
        if (!ownerActions) return;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("application/tapiz-drag-type", "document");
        event.dataTransfer.setData("application/tapiz-document-id", String(doc.id));
      }}
      onClick={() => actions.onSelect(doc.id)}
    >
      <Icon.FileText size={14} style={{ color: "var(--color-txt-4)" }} />
      <span className="flex-1 text-sm truncate" style={{ color: "var(--color-txt-2)" }}>{doc.title}</span>
      <PermissionBadge permission={doc.permission} />
      <div className="flex items-center gap-1 opacity-80" onClick={(e) => e.stopPropagation()}>
        {ownerActions && actions.onShareDocument && (
          <button type="button" title={t("actions.share")} onClick={() => actions.onShareDocument!(doc)}>
            <span style={{ color: "var(--color-txt-4)" }}><ShareNodesIcon /></span>
          </button>
        )}
        {actions.onDownloadDocumentPdf && (
          <button type="button" title={t("pdf.download")} onClick={() => actions.onDownloadDocumentPdf!(doc)}>
            <Icon.Download size={13} style={{ color: "var(--color-txt-4)" }} />
          </button>
        )}
        {(ownerActions || canEdit) && actions.onRenameDocument && (
          <button type="button" title={t("actions.rename")} onClick={() => actions.onRenameDocument!(doc)}>
            <Icon.Edit size={13} style={{ color: "var(--color-txt-4)" }} />
          </button>
        )}
        {(ownerActions || canEdit) && actions.onDuplicateDocument && (
          <button type="button" title={t("actions.duplicate")} onClick={() => actions.onDuplicateDocument!(doc)}>
            <Icon.Copy size={13} style={{ color: "var(--color-txt-4)" }} />
          </button>
        )}
        {ownerActions && actions.onDeleteDocument && (
          <button type="button" title={t("actions.delete")} onClick={() => actions.onDeleteDocument!(doc)}>
            <Icon.Trash size={13} style={{ color: "var(--color-danger, #d9534f)" }} />
          </button>
        )}
      </div>
    </div>
  );
}
