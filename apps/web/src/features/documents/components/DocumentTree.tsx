import { useMemo, useState } from "react";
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

function FinderFolderIcon({ open = false }: { open?: boolean }) {
  return (
    <svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true">
      <path d="M1.25 3.1h5.05l1.1-1.35h2.95c.9 0 1.55.18 2 .62.45.43.67 1.02.67 1.75v6.15c0 .62-.2 1.1-.58 1.45-.39.35-.92.53-1.59.53H2.6c-.67 0-1.2-.18-1.58-.53-.38-.35-.57-.83-.57-1.45V4.5c0-.45.14-.8.42-1.04.28-.24.64-.36 1.08-.36Z" fill={open ? "#bcd8f5" : "#9fc2ea"} />
      <path d="M1.3 4.2h13.35c.26 0 .39.12.39.36l-.86 6.18c-.05.43-.28.76-.67.99-.39.22-.86.34-1.39.34H2.96c-.58 0-1.03-.11-1.35-.34-.33-.23-.49-.55-.49-.97V4.63c0-.29.06-.43.18-.43Z" fill={open ? "#dcecff" : "#cfe3fb"} stroke="#7ea7d4" strokeWidth=".55" />
      <path d="M1.95 5.05h11.2" stroke="rgba(255,255,255,.75)" strokeWidth=".55" />
    </svg>
  );
}

function WordDocumentIcon() {
  return (
    <svg width="15" height="16" viewBox="0 0 15 16" aria-hidden="true">
      <path d="M3 1.2h5.85l3.15 3.1v9.4c0 .74-.42 1.1-1.25 1.1H3c-.83 0-1.25-.36-1.25-1.1V2.3c0-.73.42-1.1 1.25-1.1Z" fill="#f7fbff" stroke="#8eb2d8" strokeWidth=".65" />
      <path d="M8.85 1.2v2.45c0 .44.22.65.67.65h2.48" fill="#dbeafe" />
      <path d="M8.85 1.2v2.45c0 .44.22.65.67.65h2.48" stroke="#8eb2d8" strokeWidth=".65" />
      <rect x="2.65" y="4.65" width="3.1" height="6.55" rx=".55" fill="#2f74c0" />
      <path d="M7.15 6.25h3.1M7.15 7.95h3.1M7.15 9.65h2.35" stroke="#8eb2d8" strokeWidth=".7" strokeLinecap="round" />
    </svg>
  );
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
      className="flex items-center gap-2 px-2 py-1.5 cursor-pointer rounded-sm transition-colors"
      style={{
        background: selected ? "color-mix(in srgb, #b8d8fb 12%, transparent)" : "transparent",
        boxShadow: selected ? "inset 2px 0 0 #8eb2d8" : "none",
      }}
      onClick={() => actions.onSelect(doc.id)}
    >
      <WordDocumentIcon />
      <span className="flex-1 text-sm truncate" style={{ color: "var(--color-txt-2)" }}>{doc.title}</span>
      <PermissionBadge permission={doc.permission} />
      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-80" onClick={(e) => e.stopPropagation()}>
        {(ownerActions || canEdit) && actions.onDuplicateDocument && (
          <button type="button" title={t("actions.duplicate")} onClick={() => actions.onDuplicateDocument!(doc)}>
            <Icon.Copy size={13} style={{ color: "var(--color-txt-4)" }} />
          </button>
        )}
        {ownerActions && actions.onShareDocument && (
          <button type="button" title={t("actions.share")} onClick={() => actions.onShareDocument!(doc)}>
            <Icon.ExternalLink size={13} style={{ color: "var(--color-txt-4)" }} />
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

/** Subject document tree: one level of folders, with documents in root or inside a folder. */
export function DocumentTree({ bucket, selectedId, ownerActions, actions }: Props) {
  const { t } = useTranslation("documents");
  const [expandedFolders, setExpandedFolders] = useState<Set<number>>(new Set());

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

  const toggleFolder = (folderId: number) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  };

  return (
    <div className="flex flex-col">
      {rootFolders.map((folder) => (
        <div key={folder.id} className="flex flex-col mb-1 last:mb-0">
          <div
            className="group flex items-center gap-2 px-2 py-1.5 rounded-sm"
            style={{
              background: "transparent",
            }}
          >
            <button type="button" onClick={() => toggleFolder(folder.id)} className="shrink-0" style={{ color: "var(--color-txt-4)" }}>
              {expandedFolders.has(folder.id) ? <Icon.ChevronDown size={14} /> : <Icon.ChevronRight size={14} />}
            </button>
            <FinderFolderIcon open={expandedFolders.has(folder.id)} />
            <span className="flex-1 text-sm font-medium truncate" style={{ color: "var(--color-txt-2)" }}>{folder.name}</span>
            <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-80">
              {ownerActions && actions.onShareFolder && (
                <button type="button" title={t("actions.share")} onClick={() => actions.onShareFolder!(folder)}>
                  <Icon.ExternalLink size={13} style={{ color: "var(--color-txt-4)" }} />
                </button>
              )}
              {ownerActions && actions.onRenameFolder && (
                <button type="button" title={t("actions.rename")} onClick={() => actions.onRenameFolder!(folder)}>
                  <Icon.Edit size={13} style={{ color: "var(--color-txt-4)" }} />
                </button>
              )}
              {ownerActions && actions.onDeleteFolder && (
                <button type="button" title={t("actions.delete")} onClick={() => actions.onDeleteFolder!(folder)}>
                  <Icon.Trash size={13} style={{ color: "var(--color-danger, #d9534f)" }} />
                </button>
              )}
            </div>
          </div>
          {expandedFolders.has(folder.id) && (
            <div className="pl-6 pt-0.5">
              {(docsByFolder.get(folder.id) ?? []).sort((a, b) => a.sortOrder - b.sortOrder).map((doc) => (
                <DocumentRow key={doc.id} doc={doc} selected={doc.id === selectedId}
                  ownerActions={ownerActions} actions={actions} />
              ))}
            </div>
          )}
        </div>
      ))}

      <div className="pl-6">
        {rootDocs.sort((a, b) => a.sortOrder - b.sortOrder).map((doc) => (
          <DocumentRow key={doc.id} doc={doc} selected={doc.id === selectedId}
            ownerActions={ownerActions} actions={actions} />
        ))}
      </div>
    </div>
  );
}
