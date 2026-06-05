import type { DragEvent, ReactNode } from "react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { DocumentTreeBucket } from "../models/DocumentTreeDto";
import type { DocumentNodeDto } from "../models/DocumentDto";
import type { FolderNodeDto } from "../models/DocumentFolderDto";

export interface DocumentTreeActions {
  onSelect: (documentId: number) => void;
  onCreateDocumentInFolder?: (folder: FolderNodeDto) => void;
  onShareDocument?: (doc: DocumentNodeDto) => void;
  onDownloadDocumentPdf?: (doc: DocumentNodeDto) => void;
  onRenameDocument?: (doc: DocumentNodeDto) => void;
  onDuplicateDocument?: (doc: DocumentNodeDto) => void;
  onDeleteDocument?: (doc: DocumentNodeDto) => void;
  onMoveDocument?: (doc: DocumentNodeDto, targetFolder: FolderNodeDto) => void;
  onMoveDocumentToRoot?: (doc: DocumentNodeDto) => void;
  onMoveFolder?: (folder: FolderNodeDto, targetFolder: FolderNodeDto | null) => void;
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

function AddDocumentIcon() {
  return (
    <svg width="15" height="16" viewBox="0 0 15 16" aria-hidden="true">
      <path d="M3 1.25h5.45l2.55 2.5v7.55c0 .95-.45 1.45-1.35 1.45H3c-.9 0-1.35-.5-1.35-1.45V2.7c0-.97.45-1.45 1.35-1.45Z" fill="#f7fbff" stroke="#8eb2d8" strokeWidth=".65" />
      <path d="M8.45 1.25v2.1c0 .4.2.6.58.6h2.02" fill="#dbeafe" stroke="#8eb2d8" strokeWidth=".65" />
      <path d="M6.35 6.2v3.15M4.78 7.78h3.15" stroke="#2f74c0" strokeWidth=".85" strokeLinecap="round" />
    </svg>
  );
}

function ShareNodesIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="3" cy="7" r="1.35" fill="none" stroke="currentColor" strokeWidth="1.15" />
      <circle cx="10.6" cy="3.1" r="1.35" fill="none" stroke="currentColor" strokeWidth="1.15" />
      <circle cx="10.6" cy="10.9" r="1.35" fill="none" stroke="currentColor" strokeWidth="1.15" />
      <path d="M4.1 6.3 9.45 3.8M4.1 7.7l5.35 2.5" fill="none" stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" />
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
      draggable={ownerActions}
      style={{
        background: selected ? "color-mix(in srgb, #b8d8fb 12%, transparent)" : "transparent",
        boxShadow: selected ? "inset 2px 0 0 #8eb2d8" : "none",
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

function findFolderDescendants(
  folderId: number,
  childrenByFolder: Map<number | null, FolderNodeDto[]>,
  acc: Set<number> = new Set(),
): Set<number> {
  const children = childrenByFolder.get(folderId) ?? [];
  children.forEach((child) => {
    if (!acc.has(child.id)) {
      acc.add(child.id);
      findFolderDescendants(child.id, childrenByFolder, acc);
    }
  });
  return acc;
}

/** Subject document tree with nested folders, root documents, and drag-and-drop move support. */
export function DocumentTree({ bucket, selectedId, ownerActions, actions }: Props) {
  const { t } = useTranslation("documents");
  const [expandedFolders, setExpandedFolders] = useState<Set<number>>(new Set());
  const [dropTarget, setDropTarget] = useState<string | null>(null);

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

  const childFoldersByParent = useMemo(() => {
    const map = new Map<number | null, FolderNodeDto[]>();
    bucket.folders.forEach((folder) => {
      const key = folder.parentId ?? null;
      const children = map.get(key) ?? [];
      children.push(folder);
      map.set(key, children);
    });
    map.forEach((children) => children.sort((a, b) => a.sortOrder - b.sortOrder));
    return map;
  }, [bucket.folders]);

  const folderDescendants = useMemo(() => {
    const map = new Map<number, Set<number>>();
    bucket.folders.forEach((folder) => {
      map.set(folder.id, findFolderDescendants(folder.id, childFoldersByParent));
    });
    return map;
  }, [bucket.folders, childFoldersByParent]);

  const rootFolders = childFoldersByParent.get(null) ?? [];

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

  const clearDropTarget = () => setDropTarget(null);

  const handleRootDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!ownerActions) return;
    event.preventDefault();
    clearDropTarget();

    const dragType = event.dataTransfer.getData("application/tapiz-drag-type");
    if (dragType === "document" && actions.onMoveDocumentToRoot) {
      const draggedId = Number(event.dataTransfer.getData("application/tapiz-document-id"));
      const draggedDoc = bucket.documents.find((doc) => doc.id === draggedId);
      if (draggedDoc && draggedDoc.folderId != null) actions.onMoveDocumentToRoot(draggedDoc);
      return;
    }

    if (dragType === "folder" && actions.onMoveFolder) {
      const draggedId = Number(event.dataTransfer.getData("application/tapiz-folder-id"));
      const draggedFolder = bucket.folders.find((folder) => folder.id === draggedId);
      if (draggedFolder && draggedFolder.parentId != null) actions.onMoveFolder(draggedFolder, null);
    }
  };

  const renderFolder = (folder: FolderNodeDto, depth = 0): ReactNode => {
    const isExpanded = expandedFolders.has(folder.id);
    const childFolders = childFoldersByParent.get(folder.id) ?? [];
    const childDocs = (docsByFolder.get(folder.id) ?? []).sort((a, b) => a.sortOrder - b.sortOrder);

    return (
      <div key={folder.id} className="flex flex-col mb-1 last:mb-0">
        <div
          className="flex items-center gap-2 px-2 py-1.5 rounded-sm"
          style={{
            marginLeft: `${depth * 14}px`,
            background: dropTarget === `folder:${folder.id}`
              ? "color-mix(in srgb, #b8d8fb 14%, transparent)"
              : "transparent",
          }}
          draggable={ownerActions}
          onDragStart={(event) => {
            if (!ownerActions || !actions.onMoveFolder) return;
            event.stopPropagation();
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("application/tapiz-drag-type", "folder");
            event.dataTransfer.setData("application/tapiz-folder-id", String(folder.id));
          }}
          onDragOver={(event) => {
            if (!ownerActions) return;
            const dragType = event.dataTransfer.getData("application/tapiz-drag-type");
            if (
              (dragType === "document" && actions.onMoveDocument)
              || (dragType === "folder" && actions.onMoveFolder)
            ) {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              if (dropTarget !== `folder:${folder.id}`) setDropTarget(`folder:${folder.id}`);
            }
          }}
          onDragLeave={(event) => {
            if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
            if (dropTarget === `folder:${folder.id}`) clearDropTarget();
          }}
          onDrop={(event) => {
            if (!ownerActions) return;
            event.preventDefault();
            clearDropTarget();

            const dragType = event.dataTransfer.getData("application/tapiz-drag-type");
            if (dragType === "document" && actions.onMoveDocument) {
              const draggedId = Number(event.dataTransfer.getData("application/tapiz-document-id"));
              const draggedDoc = bucket.documents.find((doc) => doc.id === draggedId);
              if (!draggedDoc || draggedDoc.folderId === folder.id) return;
              actions.onMoveDocument(draggedDoc, folder);
              return;
            }

            if (dragType === "folder" && actions.onMoveFolder) {
              const draggedId = Number(event.dataTransfer.getData("application/tapiz-folder-id"));
              const draggedFolder = bucket.folders.find((entry) => entry.id === draggedId);
              if (!draggedFolder) return;
              if (draggedFolder.id === folder.id) return;
              if (draggedFolder.parentId === folder.id) return;
              if (folderDescendants.get(draggedFolder.id)?.has(folder.id)) return;
              actions.onMoveFolder(draggedFolder, folder);
            }
          }}
        >
          <button type="button" onClick={() => toggleFolder(folder.id)} className="shrink-0" style={{ color: "var(--color-txt-4)" }}>
            {isExpanded ? <Icon.ChevronDown size={14} /> : <Icon.ChevronRight size={14} />}
          </button>
          <button
            type="button"
            onClick={() => toggleFolder(folder.id)}
            className="flex flex-1 items-center gap-2 min-w-0 text-left"
          >
            <FinderFolderIcon open={isExpanded} />
            <span className="flex-1 text-sm font-medium truncate" style={{ color: "var(--color-txt-2)" }}>{folder.name}</span>
          </button>
          <div className="flex items-center gap-1 opacity-80" onClick={(e) => e.stopPropagation()}>
            {ownerActions && actions.onCreateDocumentInFolder && (
              <button type="button" title={t("actions.newDocument")} onClick={() => actions.onCreateDocumentInFolder!(folder)}>
                <AddDocumentIcon />
              </button>
            )}
            {ownerActions && actions.onShareFolder && (
              <button type="button" title={t("actions.share")} onClick={() => actions.onShareFolder!(folder)}>
                <span style={{ color: "var(--color-txt-4)" }}><ShareNodesIcon /></span>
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
        {isExpanded && (
          <div className="pt-0.5">
            {childFolders.map((childFolder) => renderFolder(childFolder, depth + 1))}
            {childDocs.length > 0 && (
              <div style={{ marginLeft: `${(depth + 1) * 14}px` }}>
                {childDocs.map((doc) => (
                  <DocumentRow
                    key={doc.id}
                    doc={doc}
                    selected={doc.id === selectedId}
                    ownerActions={ownerActions}
                    actions={actions}
                  />
                ))}
              </div>
            )}
            {childFolders.length === 0 && childDocs.length === 0 && (
              <p
                className="text-xs py-1.5"
                style={{ marginLeft: `${(depth + 1) * 14}px`, color: "var(--color-txt-4)" }}
              >
                {t("workspace.emptySubject")}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col">
      {rootFolders.map((folder) => renderFolder(folder))}

      <div
        className="pl-6 rounded-sm"
        style={{
          background: dropTarget === "root" ? "color-mix(in srgb, #b8d8fb 10%, transparent)" : "transparent",
        }}
        onDragOver={(event) => {
          if (!ownerActions) return;
          const dragType = event.dataTransfer.getData("application/tapiz-drag-type");
          if (
            (dragType === "document" && actions.onMoveDocumentToRoot)
            || (dragType === "folder" && actions.onMoveFolder)
          ) {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            if (dropTarget !== "root") setDropTarget("root");
          }
        }}
        onDragLeave={(event) => {
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
          if (dropTarget === "root") clearDropTarget();
        }}
        onDrop={handleRootDrop}
      >
        {rootDocs.sort((a, b) => a.sortOrder - b.sortOrder).map((doc) => (
          <DocumentRow key={doc.id} doc={doc} selected={doc.id === selectedId}
            ownerActions={ownerActions} actions={actions} />
        ))}
      </div>
    </div>
  );
}
