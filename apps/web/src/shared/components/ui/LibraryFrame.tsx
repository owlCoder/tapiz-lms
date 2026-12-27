import type { ReactNode } from "react";
import { FolderTile } from "./FolderTile";
import type { LibraryFolder } from "./LibraryFrame.types";

interface LibraryFrameProps {
  railLabel: string;
  rootLabel: string;
  rootIcon: ReactNode;
  rootCount: number;
  folders: LibraryFolder[];
  currentId: number | null;
  dragType: string;
  onOpen: (folderId: number | null) => void;
  onDropItem: (folderId: number, itemId: number) => void;
  railFooter?: ReactNode;
  toolbar: ReactNode;
  children: ReactNode;
  /** Height of the frame on a wide screen, when the page has something above it. */
  className?: string;
}

/** A gallery with its folders always beside it: the tree on the left, the open folder on the right. */
export function LibraryFrame({ railLabel, rootLabel, rootIcon, rootCount, folders, currentId, dragType, onOpen, onDropItem, railFooter, toolbar, children, className = "lg:h-[calc(100dvh-11rem)] lg:min-h-96" }: LibraryFrameProps) {
  const known = new Set(folders.map((folder) => folder.id));
  const branch = (parentId: number | null, seen: number): LibraryFolder[] => seen > 2 ? [] : folders
    .filter((folder) => (folder.parentId != null && known.has(folder.parentId) ? folder.parentId : null) === parentId)
    .flatMap((folder) => [folder, ...branch(folder.id, seen + 1)]);
  const box = "rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)";

  return (
    <div className={`grid gap-3 lg:grid-cols-[16rem_minmax(0,1fr)] ${className}`}>
      <nav aria-label={railLabel} className={`flex min-h-0 flex-col self-start overflow-hidden lg:self-stretch ${box}`}>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-auto p-2">
          <li>
            <button
              type="button"
              onClick={() => onOpen(null)}
              aria-current={currentId === null ? "true" : undefined}
              className={`flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left ${currentId === null ? "bg-(--tapiz-accent-soft)" : "hover:bg-(--tapiz-hover)"}`}
            >
              <span aria-hidden className="shrink-0 text-txt-2">{rootIcon}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-txt-1">{rootLabel}</span>
              <span className="shrink-0 pr-1 text-xs tabular-nums text-txt-4">{rootCount}</span>
            </button>
          </li>
          {branch(null, 0).map((folder) => (
            <FolderTile
              key={folder.id}
              folder={folder}
              active={folder.id === currentId}
              nested={folder.parentId != null}
              dragType={dragType}
              onOpen={() => onOpen(folder.id)}
              onDropItem={(itemId) => onDropItem(folder.id, itemId)}
            />
          ))}
        </ul>
        {railFooter && <div className="border-t border-(--tapiz-card-border) p-2">{railFooter}</div>}
      </nav>
      <section className={`flex min-h-0 min-w-0 flex-col overflow-hidden ${box}`}>
        <div className="flex flex-wrap items-center gap-2 border-b border-(--tapiz-card-border) p-3">{toolbar}</div>
        <div className="min-h-0 flex-1 overflow-auto p-3">{children}</div>
      </section>
    </div>
  );
}
