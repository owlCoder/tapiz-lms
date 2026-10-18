import type { DragEvent } from "react";
import * as Icon from "@tapizlabs/ui";

interface Crumb {
  /** Folder id, or null for the subject's own root. */
  id: number | null;
  name: string;
}

interface Props {
  crumbs: Crumb[];
  subjectsTitle: string;
  /** Suppresses the root-level title when the surrounding shell already names the surface. */
  hideRootTitle?: boolean;
  backLabel: string;
  dropTargetId: string | null;
  onNavigateRoot: () => void;
  onNavigateFolder: (folderId: number | null) => void;
  onDragOverCrumb: (folderId: number | null, key: string) => (event: DragEvent) => void;
  onDropCrumb: (folderId: number | null) => (event: DragEvent) => void;
  onDragLeaveCrumb: () => void;
}

/**
 * Path bar for the finder browser, and its second drop zone.
 *
 * Crumbs accept drops so an entry can be moved *up* a level without navigating there first, which is
 * the move a one-level-at-a-time browser would otherwise make awkward.
 *
 * Space is given to the *current* location first. Ancestors are allowed to shrink and truncate,
 * because the last crumb is the one answering "where am I" - the question the whole browser exists
 * to answer. Long subject names are common, so without this the trail truncates exactly backwards.
 */
export function FinderBreadcrumb({
  crumbs, subjectsTitle, hideRootTitle, backLabel, dropTargetId,
  onNavigateRoot, onNavigateFolder, onDragOverCrumb, onDropCrumb, onDragLeaveCrumb,
}: Props) {
  const dropClasses = (key: string) =>
    dropTargetId === key ? "bg-(--tapiz-selected-soft) ring-1 ring-(--tapiz-selected-border)" : "hover:bg-ink-300/70";

  // At the root there is nothing to navigate back to, so the title is decoration. A shell that
  // already names the surface above the browser suppresses it rather than repeating itself.
  if (crumbs.length === 0) {
    if (hideRootTitle) return null;
    return (
      <span className="flex min-w-0 items-center gap-1.5 px-1.5 text-xs-plus font-semibold text-txt-1">
        <Icon.Folder size={15} className="shrink-0 text-primary-300" />
        <span className="truncate">{subjectsTitle}</span>
      </span>
    );
  }

  const parentCrumb = crumbs.length > 1 ? crumbs[crumbs.length - 2] : null;
  const lastIndex = crumbs.length - 1;

  return (
    <nav aria-label={subjectsTitle} className="flex min-w-0 flex-1 items-center gap-1">
      <button
        type="button"
        title={backLabel}
        aria-label={backLabel}
        onClick={() => (parentCrumb ? onNavigateFolder(parentCrumb.id) : onNavigateRoot())}
        onDragOver={onDragOverCrumb(parentCrumb ? parentCrumb.id : null, "crumb:back")}
        onDragLeave={onDragLeaveCrumb}
        onDrop={onDropCrumb(parentCrumb ? parentCrumb.id : null)}
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-txt-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-300/45 ${dropClasses("crumb:back")}`}
      >
        <Icon.ChevronLeft size={15} />
      </button>

      <ol className="flex min-w-0 flex-1 items-center gap-0.5 text-2xs">
        {/*
          * The "Subjects" root collapses to its icon as soon as there is an ancestor competing for
          * width: it is always reachable via the back button, so its label is the first thing worth
          * dropping. It keeps an accessible name so it never becomes an unlabelled button.
          */}
        <li className="shrink-0">
          <button
            type="button"
            aria-label={subjectsTitle}
            title={subjectsTitle}
            onClick={onNavigateRoot}
            onDragOver={onDragOverCrumb(null, "crumb:subjects")}
            onDragLeave={onDragLeaveCrumb}
            onDrop={onDropCrumb(null)}
            className={`flex items-center rounded-md px-1.5 py-1 font-medium text-txt-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-300/45 ${dropClasses("crumb:subjects")}`}
          >
            {crumbs.length > 1 ? (
              <Icon.Folder size={13} aria-hidden="true" />
            ) : (
              <span className="max-w-24 truncate">{subjectsTitle}</span>
            )}
          </button>
        </li>
        {crumbs.map((crumb, index) => {
          const isLast = index === lastIndex;
          const key = `crumb:${crumb.id ?? "root"}`;
          return (
            <li
              key={key}
              /*
               * Ancestors shrink (min-w-0 + a cap) so the current folder keeps its width; the last
               * crumb may grow into whatever is left.
               */
              className={`tz-finder-crumb flex items-center gap-0.5 ${isLast ? "min-w-0 flex-1" : "min-w-0 shrink"}`}
            >
              <Icon.ChevronRight size={12} className="shrink-0 text-txt-4/70" aria-hidden="true" />
              <button
                type="button"
                aria-current={isLast ? "page" : undefined}
                title={crumb.name}
                onClick={() => onNavigateFolder(crumb.id)}
                onDragOver={onDragOverCrumb(crumb.id, key)}
                onDragLeave={onDragLeaveCrumb}
                onDrop={onDropCrumb(crumb.id)}
                className={`truncate rounded-md px-1.5 py-1 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-300/45 ${
                  isLast ? "font-semibold text-txt-1" : "max-w-28 font-medium text-txt-4"
                } ${dropClasses(key)}`}
              >
                {crumb.name}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
