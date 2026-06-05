import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { DocumentTreeBucket } from "../models/DocumentTreeDto";
import type { DocumentNodeDto } from "../models/DocumentDto";
import type { FolderNodeDto } from "../models/DocumentFolderDto";

export interface DocumentTreeActions {
  onSelect: (documentId: number) => void;
  onShareDocument?: (doc: DocumentNodeDto) => void;
  onDuplicateDocument?: (doc: DocumentNodeDto) => void;
  onDeleteDocument?: (doc: DocumentNodeDto) => void;
  onShareFolder?: (folder: FolderNodeDto) => void;
  onRenameFolder?: (folder: FolderNodeDto) => void;
  onDeleteFolder?: (folder: FolderNodeDto) => void;
}

interface Props {
  bucket: DocumentTreeBucket;
  selectedId: number | null;
  /** True for the "mine" bucket where owner actions are available. */
  ownerActions: boolean;
  actions: DocumentTreeActions;
}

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

function DocumentRow({ doc, selected, ownerActions, actions }: {
  doc: DocumentNodeDto; selected: boolean; ownerActions: boolean; actions: DocumentTreeActions;
}) {
  const { t } = useTranslation("documents");
  const canEdit = doc.permission === "owner" || doc.permission === "edit";
  return (
    <div
      className="flex items-center gap-2 px-2 py-1.5 cursor-pointer group"
      style={{ background: selected ? "var(--color-ink-100)" : "transparent" }}
      onClick={() => actions.onSelect(doc.id)}
    >
      <Icon.FileText size={14} style={{ color: "var(--color-txt-4)" }} />
      <span className="flex-1 text-sm truncate" style={{ color: "var(--color-txt-2)" }}>{doc.title}</span>
      <PermissionBadge permission={doc.permission} />
      <div className="hidden group-hover:flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
        {(ownerActions || canEdit) && actions.onDuplicateDocument && (
          <button title={t("actions.duplicate")} onClick={() => actions.onDuplicateDocument!(doc)}>
            <Icon.Copy size={13} style={{ color: "var(--color-txt-4)" }} />
          </button>
        )}
        {ownerActions && actions.onShareDocument && (
          <button title={t("actions.share")} onClick={() => actions.onShareDocument!(doc)}>
            <Icon.ExternalLink size={13} style={{ color: "var(--color-txt-4)" }} />
          </button>
        )}
        {ownerActions && actions.onDeleteDocument && (
          <button title={t("actions.delete")} onClick={() => actions.onDeleteDocument!(doc)}>
            <Icon.Trash size={13} style={{ color: "var(--color-danger, #d9534f)" }} />
          </button>
        )}
      </div>
    </div>
  );
}

/** Subject document tree: one level of folders, with documents in root or inside a folder. */
export function DocumentTree({ bucket, selectedId, ownerActions, actions }: Props) {
  const { t } = useTranslation("documents");

  const folderIds = useMemo(() => new Set(bucket.folders.map((f) => f.id)), [bucket.folders]);

  // A document is shown at root if it has no folder, or if its folder is not in this bucket — e.g. a
  // document shared directly while its owner's folder was not shared (otherwise it would vanish).
  const rootDocs = useMemo(
    () => bucket.documents.filter((d) => d.folderId == null || !folderIds.has(d.folderId)),
    [bucket.documents, folderIds],
  );
  const docsByFolder = useMemo(() => {
    const map = new Map<number, DocumentNodeDto[]>();
    for (const d of bucket.documents) {
      if (d.folderId != null && folderIds.has(d.folderId)) {
        const arr = map.get(d.folderId) ?? [];
        arr.push(d);
        map.set(d.folderId, arr);
      }
    }
    return map;
  }, [bucket.documents, folderIds]);

  const rootFolders = bucket.folders.filter((f) => f.parentId == null)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (bucket.folders.length === 0 && bucket.documents.length === 0) {
    return <p className="text-xs px-2 py-4" style={{ color: "var(--color-txt-4)" }}>{t("tree.empty")}</p>;
  }

  return (
    <div className="flex flex-col">
      {rootFolders.map((folder) => (
        <div key={folder.id} className="flex flex-col">
          <div className="flex items-center gap-2 px-2 py-1.5 group">
            <Icon.Layers size={14} style={{ color: "var(--color-primary-300)" }} />
            <span className="flex-1 text-sm font-medium truncate" style={{ color: "var(--color-txt-2)" }}>{folder.name}</span>
            <div className="hidden group-hover:flex items-center gap-1">
              {ownerActions && actions.onShareFolder && (
                <button title={t("actions.share")} onClick={() => actions.onShareFolder!(folder)}>
                  <Icon.ExternalLink size={13} style={{ color: "var(--color-txt-4)" }} />
                </button>
              )}
              {ownerActions && actions.onRenameFolder && (
                <button title={t("actions.rename")} onClick={() => actions.onRenameFolder!(folder)}>
                  <Icon.Edit size={13} style={{ color: "var(--color-txt-4)" }} />
                </button>
              )}
              {ownerActions && actions.onDeleteFolder && (
                <button title={t("actions.delete")} onClick={() => actions.onDeleteFolder!(folder)}>
                  <Icon.Trash size={13} style={{ color: "var(--color-danger, #d9534f)" }} />
                </button>
              )}
            </div>
          </div>
          <div className="pl-5">
            {(docsByFolder.get(folder.id) ?? []).sort((a, b) => a.sortOrder - b.sortOrder).map((doc) => (
              <DocumentRow key={doc.id} doc={doc} selected={doc.id === selectedId}
                ownerActions={ownerActions} actions={actions} />
            ))}
          </div>
        </div>
      ))}

      {rootDocs.sort((a, b) => a.sortOrder - b.sortOrder).map((doc) => (
        <DocumentRow key={doc.id} doc={doc} selected={doc.id === selectedId}
          ownerActions={ownerActions} actions={actions} />
      ))}
    </div>
  );
}
