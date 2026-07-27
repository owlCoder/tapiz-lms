import { useMemo, useState } from "react";
import type { DragEvent, ReactNode } from "react";
import { FinderBreadcrumb } from "./FinderBreadcrumb";
import { FinderEntryRow } from "./FinderEntryRow";
import type { FinderEntry, FinderLevel, FinderLocation } from "./finderTypes";

interface Props {
  /** Roots of the browser: one per subject. Selecting one descends into it. */
  roots: FinderLevel[];
  /** Current location; `null` shows the subject list. Owned by the caller so it can survive remounts. */
  location: FinderLocation | null;
  onNavigate: (location: FinderLocation | null) => void;
  /** Opens a file entry in the editor. */
  onOpenFile: (entry: FinderEntry) => void;
  /**
   * Moves an entry into a folder, or to the level root when `targetFolderId` is null. The caller
   * decides whether the move is allowed; the browser only reports intent.
   */
  onMove: (entry: FinderEntry, targetFolderId: number | null) => void;
  /** Whether this entry may be dragged at all (ownership lives with the caller). */
  canMove: (entry: FinderEntry) => boolean;
  /** Per-entry row actions, rendered on hover/focus. */
  renderEntryActions?: (entry: FinderEntry) => ReactNode;
  /** Toolbar actions for the current location (new file, new folder). */
  renderToolbar?: (location: FinderLocation | null) => ReactNode;
  selectedFileId: number | null;
  emptyState: ReactNode;
  isLoading?: boolean;
  /** Drops the root-level title row when the shell above already names the surface. */
  hideRootTitle?: boolean;
  /** Glyph for file rows, matching the feature's document type. */
  fileIcon?: "text" | "presentation";
  labels: {
    subjectsTitle: string;
    back: string;
    itemCount: (count: number) => string;
  };
}

/**
 * One-level-at-a-time file browser, in the spirit of a desktop file manager.
 *
 * Replaces the fully-expanded tree: a tree shows every open branch at once, so with a folder per
 * topic per subject the useful rows are pushed off-screen by ancestors the user is not working in.
 * Here exactly one location is visible, and the breadcrumb rather than indentation says where you
 * are - which keeps the row list short no matter how many subjects exist.
 *
 * Drag and drop is the one interaction that must keep working across levels, so folder rows and the
 * breadcrumb are both drop targets: dropping on a crumb moves an entry *up* without navigating away.
 */
export function FinderBrowser({
  roots, location, onNavigate, onOpenFile, onMove, canMove,
  renderEntryActions, renderToolbar, selectedFileId, emptyState, isLoading = false,
  hideRootTitle = false, fileIcon, labels,
}: Props) {
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  /*
   * Depth of the location the list is currently showing. Compared against the incoming depth to
   * pick the slide direction, so the animation reflects the move the user actually made rather
   * than assuming every navigation goes deeper.
   */
  const depth = location ? (location.folderId != null ? 2 : 1) : 0;
  const [motion, setMotion] = useState({ depth, back: false });

  if (motion.depth !== depth) {
    // Derived from props during render (no effect needed): a level change is a render-time fact.
    setMotion({ depth, back: depth < motion.depth });
  }

  const activeLevel = useMemo(
    () => (location ? roots.find((root) => root.subjectId === location.subjectId) ?? null : null),
    [roots, location],
  );

  /*
   * Entries shown right now. At subject level that is the subject list; inside a subject it is the
   * folders and files whose parent is the current folder (null at the subject's own root).
   */
  const entries = useMemo<FinderEntry[]>(() => {
    if (!location || !activeLevel) {
      return roots.map((root) => ({
        kind: "subject" as const,
        id: root.subjectId,
        name: root.subjectName,
        childCount: root.entries.filter((entry) => entry.kind === "file").length,
        subjectMeta: root.subjectMeta ?? null,
      }));
    }
    const parentId = location.folderId;
    return activeLevel.entries
      .filter((entry) => entry.parentId === parentId)
      .sort((a, b) => {
        // Folders first, then files, each alphabetical: scanning for a folder is the common case.
        if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [roots, location, activeLevel]);

  const crumbs = useMemo(() => {
    if (!location || !activeLevel) return [];
    const trail: { id: number | null; name: string }[] = [
      { id: null, name: activeLevel.subjectName },
    ];
    if (location.folderId != null) {
      // Depth is capped at two, so at most one ancestor sits between subject and current folder.
      const current = activeLevel.entries.find(
        (entry) => entry.kind === "folder" && entry.id === location.folderId,
      );
      if (current) {
        const parent = current.parentId != null
          ? activeLevel.entries.find((entry) => entry.kind === "folder" && entry.id === current.parentId)
          : null;
        if (parent) trail.push({ id: parent.id, name: parent.name });
        trail.push({ id: current.id, name: current.name });
      }
    }
    return trail;
  }, [location, activeLevel]);

  const clearDropTarget = () => setDropTargetId(null);

  const readDragEntry = (event: DragEvent): FinderEntry | null => {
    const raw = event.dataTransfer.getData("application/tapiz-finder-entry");
    if (!raw) return null;
    try {
      return JSON.parse(raw) as FinderEntry;
    } catch {
      return null;
    }
  };

  /*
   * A folder may not be dropped into itself, and with a two-level cap a folder that already holds
   * subfolders cannot become a subfolder itself - that would push its children to depth three.
   */
  const canDropInto = (dragged: FinderEntry, targetFolderId: number | null): boolean => {
    if (dragged.kind === "subject") return false;
    if (dragged.kind === "folder") {
      if (dragged.id === targetFolderId) return false;
      if (targetFolderId != null) {
        const targetIsNested = activeLevel?.entries.some(
          (entry) => entry.kind === "folder" && entry.id === targetFolderId && entry.parentId != null,
        );
        if (targetIsNested) return false;
        const draggedHasChildren = activeLevel?.entries.some(
          (entry) => entry.kind === "folder" && entry.parentId === dragged.id,
        );
        if (draggedHasChildren) return false;
      }
    }
    return dragged.parentId !== targetFolderId;
  };

  const handleDropOn = (targetFolderId: number | null) => (event: DragEvent) => {
    event.preventDefault();
    clearDropTarget();
    const dragged = readDragEntry(event);
    if (!dragged || !canDropInto(dragged, targetFolderId)) return;
    onMove(dragged, targetFolderId);
  };

  const handleDragOver = (targetFolderId: number | null, key: string) => (event: DragEvent) => {
    const dragged = readDragEntry(event);
    // dataTransfer payloads are unreadable during dragover in some browsers; fall back to allowing
    // the drop and re-checking on drop, where the payload is always available.
    if (dragged && !canDropInto(dragged, targetFolderId)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dropTargetId !== key) setDropTargetId(key);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* With the root title suppressed the toolbar row is empty at the root (no crumbs, no
          location-scoped actions), so the whole strip is dropped rather than left as a bare rule. */}
      {hideRootTitle && crumbs.length === 0 ? null : (
      <div className="flex min-h-11 shrink-0 items-center gap-2 border-b border-border/45 px-2.5 py-1.5">
        <FinderBreadcrumb
          crumbs={crumbs}
          subjectsTitle={labels.subjectsTitle}
          hideRootTitle={hideRootTitle}
          backLabel={labels.back}
          dropTargetId={dropTargetId}
          onNavigateRoot={() => onNavigate(null)}
          onNavigateFolder={(folderId) =>
            onNavigate(location ? { subjectId: location.subjectId, folderId } : null)}
          onDragOverCrumb={(folderId, key) => handleDragOver(folderId, key)}
          onDropCrumb={(folderId) => handleDropOn(folderId)}
          onDragLeaveCrumb={clearDropTarget}
        />
        {renderToolbar ? (
          /* Sits after the path with its own gap so a long trail truncates instead of running under it. */
          <span className="flex shrink-0 items-center gap-1 border-l border-border/40 pl-2">
            {renderToolbar(location)}
          </span>
        ) : null}
      </div>
      )}

      <div
        className={`min-h-0 flex-1 overflow-y-auto px-1.5 py-2 transition-colors ${
          dropTargetId === "current-level" ? "bg-primary-300/8" : ""
        }`}
        onDragOver={location ? handleDragOver(location.folderId, "current-level") : undefined}
        onDragLeave={(event) => {
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
          clearDropTarget();
        }}
        onDrop={location ? handleDropOn(location.folderId) : undefined}
      >
        {isLoading && entries.length === 0 ? (
          <div className="flex flex-col gap-1.5 px-2 py-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex items-center gap-2 py-1.5">
                <span className="h-4 w-4 animate-pulse rounded bg-ink-100" />
                <span className={`h-3 animate-pulse rounded bg-ink-100 ${index % 2 ? "w-3/5" : "w-4/5"}`} />
              </div>
            ))}
          </div>
        ) : entries.length === 0 ? (
          /*
           * One empty presentation at every level. An empty folder used to collapse to a bare line
           * of small print while the subject root got the full block, so descending one level made
           * the panel look broken rather than simply empty.
           */
          emptyState
        ) : (
          <div
            role="list"
            /*
             * Keyed by location so React remounts the list on every level change; without a new key
             * it would reuse the same nodes and the entry animation would never restart.
             */
            key={`${location?.subjectId ?? "root"}:${location?.folderId ?? "top"}`}
            className={`tz-finder-level flex flex-col gap-0.5 ${motion.back ? "is-back" : ""}`}
          >
            {entries.map((entry) => (
              <FinderEntryRow
                key={`${entry.kind}:${entry.id}`}
                className="tz-finder-row"
                entry={entry}
                selected={entry.kind === "file" && entry.id === selectedFileId}
                draggable={canMove(entry)}
                isDropTarget={dropTargetId === `folder:${entry.id}`}
                itemCountLabel={
                  entry.childCount != null ? labels.itemCount(entry.childCount) : null
                }
                fileIcon={fileIcon}
                onOpen={() => {
                  if (entry.kind === "file") {
                    onOpenFile(entry);
                  } else if (entry.kind === "subject") {
                    onNavigate({ subjectId: entry.id, folderId: null });
                  } else if (location) {
                    onNavigate({ subjectId: location.subjectId, folderId: entry.id });
                  }
                }}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("application/tapiz-finder-entry", JSON.stringify(entry));
                }}
                onDragOver={
                  entry.kind === "folder" ? handleDragOver(entry.id, `folder:${entry.id}`) : undefined
                }
                onDragLeave={(event) => {
                  if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                  clearDropTarget();
                }}
                onDrop={entry.kind === "folder" ? handleDropOn(entry.id) : undefined}
                actions={renderEntryActions?.(entry)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
