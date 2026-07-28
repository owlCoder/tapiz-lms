import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { FinderBrowser } from "../../../shared/components/browser";
import type { FinderEntry, FinderLevel, FinderLocation } from "../../../shared/components/browser";
import { timeAgo } from "../../../utils/date";
import type { DeckFolderNodeDto, DeckNodeDto, DeckPermission } from "../models";
import type { DeckSection, useDecksWorkspaceManager } from "../hooks/useDecksWorkspaceManager";

interface Props {
  sections: DeckSection[];
  wm: ReturnType<typeof useDecksWorkspaceManager>;
  isLoading: boolean;
  activeDeckId: number | null;
  onSelectDeck: (deckId: number) => void;
  /** Opens the template gallery for a subject, scoped to the folder currently open. */
  onRequestCreate: (subjectId: number, folderId: number | null) => void;
  /**
   * Where the finder is browsing. Controlled by the workspace rather than held here, because this
   * component unmounts while a deck is open — keeping it local would send Back to the root instead
   * of the folder the deck was opened from.
   */
  location: FinderLocation | null;
  onNavigate: (location: FinderLocation | null) => void;
}

const isOwned = (permission: DeckPermission) => permission === "owner";

const badgeFor = (permission: DeckPermission) => {
  if (permission === "owner") return null;
  return permission === "edit" ? ("canEdit" as const) : ("viewOnly" as const);
};

/**
 * Tapiz Decks shell over the shared finder browser.
 *
 * Owned and shared decks are merged into one list per subject: with a location-based browser the old
 * "shared with me" section would have to be a third place to look, and each row already states its
 * own access level.
 */
export function DeckBrowser({
  sections, wm, isLoading, activeDeckId, onSelectDeck, onRequestCreate, location, onNavigate,
}: Props) {
  const { t } = useTranslation("slides");

  const roots = useMemo<FinderLevel[]>(
    () => sections.map((section) => {
      const folders = [...section.mine.folders, ...section.shared.folders];
      const decks = [...section.mine.decks, ...section.shared.decks];
      return {
        subjectId: section.subject.id,
        subjectName: section.subject.name,
        subjectMeta: section.subject.academicYear,
        entries: [
          ...folders.map((folder) => ({
            kind: "folder" as const,
            id: folder.id,
            name: folder.name,
            parentId: folder.parentId ?? null,
            childCount:
              decks.filter((deck) => deck.folderId === folder.id).length
              + folders.filter((child) => child.parentId === folder.id).length,
            badge: badgeFor(folder.permission),
          })),
          ...decks.map((deck) => ({
            kind: "file" as const,
            id: deck.id,
            name: deck.title || t("list.untitled"),
            parentId: deck.folderId ?? null,
            meta: t("list.slideCount", { count: deck.slideCount }),
            badge: badgeFor(deck.permission),
            busy: deck.editingByAssistantId != null,
            editedLabel: t("finder.editedAt", { when: timeAgo(deck.updatedAt) }),
          })),
        ],
      };
    }),
    [sections, t],
  );

  const activeSection = location
    ? sections.find((section) => section.subject.id === location.subjectId) ?? null
    : null;

  const findDeck = (id: number): DeckNodeDto | undefined =>
    activeSection
      ? [...activeSection.mine.decks, ...activeSection.shared.decks].find((deck) => deck.id === id)
      : undefined;
  const findFolder = (id: number): DeckFolderNodeDto | undefined =>
    activeSection
      ? [...activeSection.mine.folders, ...activeSection.shared.folders].find((folder) => folder.id === id)
      : undefined;

  const actionsFor = (subjectId: number) =>
    wm.getActions(subjectId, onSelectDeck, (folderId) => onRequestCreate(subjectId, folderId));

  const handleMove = (entry: FinderEntry, targetFolderId: number | null) => {
    if (!activeSection) return;
    const actions = actionsFor(activeSection.subject.id);

    if (entry.kind === "file") {
      const deck = findDeck(entry.id);
      if (!deck || !isOwned(deck.permission)) return;
      if (targetFolderId == null) {
        actions.onMoveDeckToRoot?.(deck);
        return;
      }
      const target = findFolder(targetFolderId);
      if (target) actions.onMoveDeck?.(deck, target);
      return;
    }

    if (entry.kind === "folder") {
      const folder = findFolder(entry.id);
      if (!folder || !isOwned(folder.permission)) return;
      const target = targetFolderId != null ? findFolder(targetFolderId) ?? null : null;
      actions.onMoveFolder?.(folder, target);
    }
  };

  const canMove = (entry: FinderEntry): boolean => {
    if (entry.kind === "subject" || !activeSection) return false;
    const node = entry.kind === "file" ? findDeck(entry.id) : findFolder(entry.id);
    return node ? isOwned(node.permission) : false;
  };

  const iconButton = (
    title: string,
    onClick: () => void,
    icon: React.ReactNode,
    tone: "default" | "danger" = "default",
  ) => (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
        tone === "danger"
          ? "text-signal-400 hover:bg-signal-400/10"
          : "text-txt-4 hover:bg-primary-300/10 hover:text-primary-300"
      }`}
    >
      {icon}
    </button>
  );

  const renderEntryActions = (entry: FinderEntry) => {
    if (!activeSection) return null;
    const actions = actionsFor(activeSection.subject.id);

    if (entry.kind === "file") {
      const deck = findDeck(entry.id);
      if (!deck) return null;
      const owned = isOwned(deck.permission);
      return (
        <>
          {owned && iconButton(t("list.rename"), () => actions.onRenameDeck?.(deck), <Icon.Edit size={13} />)}
          {owned && iconButton(t("list.duplicate"), () => actions.onDuplicateDeck?.(deck), <Icon.Copy size={13} />)}
          {/* A locked deck cannot be deleted server-side, so the action is withheld. */}
          {owned && !deck.locked
            && iconButton(t("list.delete"), () => actions.onDeleteDeck?.(deck), <Icon.Trash size={13} />, "danger")}
        </>
      );
    }

    if (entry.kind === "folder") {
      const folder = findFolder(entry.id);
      if (!folder || !isOwned(folder.permission)) return null;
      return (
        <>
          {iconButton(t("folders.rename"), () => actions.onRenameFolder?.(folder), <Icon.Edit size={13} />)}
          {iconButton(t("folders.delete"), () => actions.onDeleteFolder?.(folder), <Icon.Trash size={13} />, "danger")}
        </>
      );
    }

    return null;
  };

  const renderToolbar = (current: FinderLocation | null) => {
    if (!current) return null;
    const currentFolder = current.folderId != null ? findFolder(current.folderId) : null;
    const atMaxDepth = currentFolder?.parentId != null;
    return (
      <>
        {iconButton(
          t("finder.newHere"),
          () => onRequestCreate(current.subjectId, current.folderId),
          <Icon.Plus size={15} />,
        )}
        {!atMaxDepth && iconButton(
          t("finder.newFolderHere"),
          () => wm.createFolder(current.subjectId, current.folderId),
          <Icon.FolderPlus size={15} />,
        )}
      </>
    );
  };

  return (
    <FinderBrowser
      roots={roots}
      location={location}
      onNavigate={onNavigate}
      onOpenFile={(entry) => onSelectDeck(entry.id)}
      onMove={handleMove}
      canMove={canMove}
      renderEntryActions={renderEntryActions}
      renderToolbar={renderToolbar}
      selectedFileId={activeDeckId}
      isLoading={isLoading}
      hideRootTitle
      fileIcon="presentation"
      emptyState={
        <div className="mx-1 mt-5 rounded-2xl border border-dashed border-border/70 bg-ink-100/75 px-4 py-6 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-300/10 text-primary-300">
            <Icon.Presentation size={19} />
          </span>
          <strong className="mt-3 block text-sm font-semibold text-txt-1">{t("list.emptyTitle")}</strong>
          <span className="mt-1 block text-xs leading-5 text-txt-4">{t("list.emptyDescription")}</span>
        </div>
      }
      labels={{
        subjectsTitle: t("finder.subjectsTitle"),
        back: t("finder.back"),
        itemCount: (count) => t("finder.itemCount", { count }),
      }}
    />
  );
}
