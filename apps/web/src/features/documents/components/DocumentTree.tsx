import type { DragEvent, ReactNode } from "react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { DocumentTreeBucket } from "../models/DocumentTreeDto";
import type { DocumentNodeDto } from "../models/DocumentDto";
import type { FolderNodeDto } from "../models/DocumentFolderDto";
import { DocumentRow } from "./tree/DocumentRow";
import { FinderFolderIcon, AddDocumentIcon, ShareNodesIcon } from "./tree/treeIcons";
import type { DocumentTreeActions } from "./tree/documentTreeTypes";

export type { DocumentTreeActions } from "./tree/documentTreeTypes";

interface Props {
  bucket: DocumentTreeBucket;
  selectedId: number | null;
  /** True for the "mine" bucket where owner actions are available. */
  ownerActions: boolean;
  actions: DocumentTreeActions;
  storageKey: string;
}

function readExpandedFromStorage(key: string): Set<number> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return new Set(parsed as number[]);
  } catch {
    // ignore
  }
  return new Set();
}

function writeExpandedToStorage(key: string, set: Set<number>): void {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    // ignore
  }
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
export function DocumentTree({ bucket, selectedId, ownerActions, actions, storageKey }: Props) {
  const { t } = useTranslation("documents");
  const [expandedFolders, setExpandedFolders] = useState<Set<number>>(() => readExpandedFromStorage(storageKey));
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  const folderIds = useMemo(() => new Set(bucket.folders.map((f) => f.id)), [bucket.folders]);

  // A document is shown at root if it has no folder, or if its folder is not in this bucket - e.g. a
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
    return <p className="rounded-xl bg-ink-100/35 px-3 py-3 text-xs leading-5 text-txt-4">{t("tree.empty")}</p>;
  }

  const toggleFolder = (folderId: number) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      writeExpandedToStorage(storageKey, next);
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
      <div key={folder.id} className="mb-1 flex flex-col last:mb-0">
        <div
          className={`group flex min-h-9 items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-ink-200/70 ${
            dropTarget === `folder:${folder.id}` ? "bg-primary-300/14" : ""
          }`}
          style={{ marginLeft: `${depth * 14}px` }}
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
          <button type="button" onClick={() => toggleFolder(folder.id)} className="shrink-0 text-txt-4">
            {isExpanded ? <Icon.ChevronDown size={14} /> : <Icon.ChevronRight size={14} />}
          </button>
          <button
            type="button"
            onClick={() => toggleFolder(folder.id)}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <span className="text-primary-300"><FinderFolderIcon open={isExpanded} /></span>
            <span className="flex-1 truncate text-sm font-medium text-txt-2">{folder.name}</span>
          </button>
          <div className="flex items-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
            {ownerActions && actions.onCreateDocumentInFolder && (
              <button type="button" title={t("actions.newDocument")} className="flex h-6 w-6 items-center justify-center rounded-md text-txt-4 transition-colors hover:bg-primary-300/10 hover:text-primary-300" onClick={() => actions.onCreateDocumentInFolder!(folder)}>
                <AddDocumentIcon />
              </button>
            )}
            {ownerActions && actions.onShareFolder && (
              <button type="button" title={t("actions.share")} className="flex h-6 w-6 items-center justify-center rounded-md text-txt-4 transition-colors hover:bg-primary-300/10 hover:text-primary-300" onClick={() => actions.onShareFolder!(folder)}>
                <ShareNodesIcon />
              </button>
            )}
            {ownerActions && actions.onRenameFolder && (
              <button type="button" title={t("actions.rename")} className="flex h-6 w-6 items-center justify-center rounded-md text-txt-4 transition-colors hover:bg-ink-100 hover:text-txt-2" onClick={() => actions.onRenameFolder!(folder)}>
                <Icon.Edit size={13} />
              </button>
            )}
            {ownerActions && actions.onDeleteFolder && (
              <button type="button" title={t("actions.delete")} className="flex h-6 w-6 items-center justify-center rounded-md text-warn transition-colors hover:bg-warn/10" onClick={() => actions.onDeleteFolder!(folder)}>
                <Icon.Trash size={13} />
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
                className="py-1.5 text-xs text-txt-4"
                style={{ marginLeft: `${(depth + 1) * 14}px` }}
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
        className={`rounded-lg pl-6 ${dropTarget === "root" ? "bg-primary-300/10" : ""}`}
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
