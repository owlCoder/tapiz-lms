import type { DragEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { finderEntryIcon, finderIconTone } from "./finderIcons";
import type { FinderEntry } from "./finderTypes";

interface Props {
  entry: FinderEntry;
  selected: boolean;
  draggable: boolean;
  isDropTarget: boolean;
  itemCountLabel: string | null;
  /** Glyph used for file rows; features pick the one matching their document type. */
  fileIcon?: "text" | "presentation";
  /** Motion class from the browser; the row itself owns no animation. */
  className?: string;
  onOpen: () => void;
  onDragStart: (event: DragEvent) => void;
  onDragOver?: (event: DragEvent) => void;
  onDragLeave?: (event: DragEvent) => void;
  onDrop?: (event: DragEvent) => void;
  actions?: ReactNode;
}

/**
 * One row in the finder browser: a subject, a folder, or a file.
 *
 * Folders and subjects open on a single click because in a one-level browser navigating *is* the
 * primary action - there is no expand affordance to click instead. Files open in the editor.
 */
export function FinderEntryRow({
  entry, selected, draggable, isDropTarget, itemCountLabel, fileIcon, className = "",
  onOpen, onDragStart, onDragOver, onDragLeave, onDrop, actions,
}: Props) {
  const { t } = useTranslation("common");
  const isContainer = entry.kind !== "file";

  /*
   * One supporting line, built from whatever the feature supplied. Separated by a middot rather than
   * stacked, so the row keeps a fixed two-line height whether or not an editor is known - a row that
   * grows a third line for some entries makes the list look ragged.
   */
  const metaLine = [entry.meta ?? itemCountLabel, entry.editedLabel]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      role="listitem"
      tabIndex={0}
      aria-label={entry.name}
      aria-current={selected ? "true" : undefined}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
      className={`group flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-1.5 outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-primary-300/45 ${className} ${
        isDropTarget
          ? "bg-(--tapiz-selected-soft) ring-1 ring-(--tapiz-selected-border)"
          : selected
            ? "bg-(--tapiz-selected-soft)"
            : "hover:bg-ink-300/70"
      }`}
    >
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${finderIconTone(entry.kind)}`}>
        {finderEntryIcon(entry.kind, 16, fileIcon)}
      </span>

      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className={`truncate text-xs-plus ${selected ? "font-semibold text-txt-1" : "font-medium text-txt-2"}`}>
            {entry.name}
          </span>
          {entry.busy ? (
            <Icon.Users
              size={12}
              className="shrink-0 text-signal-400"
              aria-label={entry.busyLabel ?? undefined}
            />
          ) : null}
          {entry.subjectMeta ? (
            <span className="flex h-5 shrink-0 items-center rounded-md border border-border/45 bg-ink-100/70 px-1.5 text-3xs font-medium text-txt-4">
              {entry.subjectMeta}
            </span>
          ) : null}
          {entry.badge ? (
            <span
              className={`flex h-5 shrink-0 items-center gap-1 rounded-md border px-1.5 text-3xs font-medium ${
                entry.badge === "canEdit"
                  ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
                  : "border-border/45 bg-ink-100/70 text-txt-4"
              }`}
            >
              {entry.badge === "canEdit" ? <Icon.Edit size={10} /> : <Icon.Eye size={10} />}
              {entry.badge === "canEdit" ? t("finder.canEdit") : t("finder.viewOnly")}
            </span>
          ) : null}
        </span>
        {/*
          * Revealed on hover/focus in step with the action icons on the right, so a resting list is
          * just titles and the row only fills in detail for the entry being pointed at.
          */}
        {metaLine ? (
          <span className="truncate text-2xs text-txt-4 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100">
            {metaLine}
          </span>
        ) : null}
      </span>

      {actions ? (
        <span
          className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100"
          onClick={(event) => event.stopPropagation()}
        >
          {actions}
        </span>
      ) : null}

      {isContainer ? (
        <Icon.ChevronRight size={15} className="shrink-0 text-txt-4/70" aria-hidden="true" />
      ) : null}
    </div>
  );
}
