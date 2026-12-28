import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button, Copy, Edit, EmptyState, Folder, FolderPlus, Plus, Presentation, Search, Users, Trash, Upload, type ActionMenuItem,
} from "@stative/ui";
import { FileStorageNotice } from "../../../../shared/components/shared/FileStorageNotice";
import { LibraryFrame } from "../../../../shared/components/ui/LibraryFrame";
import { ListSearchInput } from "../../../../shared/components/ui/ListSearchInput";
import { ScreenTitle } from "../../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import type { Subject } from "../../../../shared/models/Subject";
import { matchesQuery } from "../../../../utils/search";
import type { useDecksWorkspaceManager } from "../../hooks/useDecksWorkspaceManager";
import type { DeckFolderNodeDto, DeckNodeDto } from "../../models";
import { DeckCard } from "./DeckCard";
import { NewDeckStrip } from "./NewDeckStrip";

interface DeckGalleryProps {
  subject: Subject;
  wm: ReturnType<typeof useDecksWorkspaceManager>;
  folderId: number | null;
  importing: boolean;
  creating: boolean;
  /** Makes a presentation straight from the start strip, without the dialog. */
  onCreateFromTheme: (title: string, themeId: string | null, folderId: number | null) => void;
  onFolder: (folderId: number | null) => void;
  onOpen: (deckId: number) => void;
  onCreate: (folderId: number | null) => void;
  onImport: () => void;
}

/** Folders and decks of one subject, each deck shown by its first slide. */
export function DeckGallery({ subject, wm, folderId, importing, creating, onCreateFromTheme, onFolder, onOpen, onCreate, onImport }: DeckGalleryProps) {
  const { t } = useTranslation("slides");
  const [search, setSearch] = useState("");
  const section = wm.sections.find((entry) => entry.subject.id === subject.id);
  const folders = section ? [...section.mine.folders, ...section.shared.folders] : [];
  const decks = section ? [...section.mine.decks, ...section.shared.decks] : [];
  const actions = wm.getActions(subject.id, onOpen, onCreate);

  // A folder remembered from another subject, or deleted meanwhile, falls back to the top level.
  const current = folders.find((folder) => folder.id === folderId) ?? null;
  const query = search.trim();
  const shownDecks = decks.filter((deck) => (query ? matchesQuery(query, deck.title) : (deck.folderId ?? null) === (current?.id ?? null)));

  const deckActions = (deck: DeckNodeDto): ActionMenuItem[] => {
    if (deck.permission !== "owner") return [];
    const targets = [
      ...(deck.folderId != null ? [{ key: "root", label: t("gallery.moveTo", { name: t("page.title") }), icon: <Folder size={15} />, onSelect: () => actions.onMoveDeckToRoot?.(deck) }] : []),
      ...folders.filter((folder) => folder.permission === "owner" && folder.id !== deck.folderId)
        .map((folder) => ({ key: `folder-${folder.id}`, label: t("gallery.moveTo", { name: folder.name }), icon: <Folder size={15} />, onSelect: () => actions.onMoveDeck?.(deck, folder) })),
    ];
    return [
      { key: "rename", label: t("list.rename"), icon: <Edit size={15} />, onSelect: () => actions.onRenameDeck?.(deck) },
      { key: "share", label: t("share.action"), icon: <Users size={15} />, onSelect: () => actions.onShareDeck?.(deck) },
      { key: "duplicate", label: t("list.duplicate"), icon: <Copy size={15} />, onSelect: () => actions.onDuplicateDeck?.(deck) },
      ...targets,
      // A locked deck cannot be deleted server-side, so the action is withheld.
      ...(deck.locked ? [] : [{ key: "delete", label: t("list.delete"), icon: <Trash size={15} />, danger: true, onSelect: () => actions.onDeleteDeck?.(deck) }]),
    ];
  };

  const folderActions = (folder: DeckFolderNodeDto): ActionMenuItem[] => folder.permission !== "owner" ? [] : [
    { key: "rename", label: t("folders.rename"), icon: <Edit size={15} />, onSelect: () => actions.onRenameFolder?.(folder) },
    { key: "delete", label: t("folders.delete"), icon: <Trash size={15} />, danger: true, onSelect: () => actions.onDeleteFolder?.(folder) },
  ];

  return (
    <div className="w-full space-y-3">
      <ScreenTitle title={t("page.title")} subtitle={`${subject.name} · ${t("gallery.deckCount", { count: decks.length })}`}>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={<Upload size={15} />} loading={importing} onClick={onImport}>{t("actions.importArchive")}</Button>
          <Button variant="primary" icon={<Plus size={16} />} onClick={() => onCreate(current?.id ?? null)}>{t("list.create")}</Button>
        </div>
      </ScreenTitle>

      <FileStorageNotice />

      <NewDeckStrip
        busy={creating}
        onCreate={(title, themeId) => onCreateFromTheme(title, themeId, current?.id ?? null)}
        onMore={() => onCreate(current?.id ?? null)}
      />

      <LibraryFrame
        className="lg:h-[calc(100dvh-23rem)] lg:min-h-80"
        railLabel={t("gallery.path")}
        rootLabel={t("page.title")}
        rootIcon={<Presentation size={17} />}
        rootCount={decks.filter((deck) => deck.folderId == null).length}
        currentId={current?.id ?? null}
        dragType="application/x-deck"
        folders={folders.map((folder) => ({
          id: folder.id,
          parentId: folder.parentId ?? null,
          name: folder.name,
          count: decks.filter((deck) => deck.folderId === folder.id).length,
          menuLabel: t("gallery.folderActions", { title: folder.name }),
          actions: folderActions(folder),
        }))}
        onOpen={(next) => { setSearch(""); onFolder(next); }}
        onDropItem={(targetId, itemId) => {
          const folder = folders.find((entry) => entry.id === targetId);
          const deck = decks.find((entry) => entry.id === itemId);
          if (folder?.permission === "owner" && deck?.permission === "owner") actions.onMoveDeck?.(deck, folder);
        }}
        railFooter={/* Folders nest two deep. */
          !current?.parentId && <Button variant="ghost" fullWidth icon={<FolderPlus size={15} />} onClick={() => wm.createFolder(subject.id, current?.id ?? null)}>{t("folders.create")}</Button>}
        toolbar={
          <>
            <ListSearchInput className="min-w-0 flex-1 sm:w-72 sm:flex-none" value={search} onChange={setSearch} placeholder={t("gallery.search")} />
          </>
        }
      >
        {section?.isLoading ? <PageLoadingState /> : shownDecks.length > 0 ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
            {shownDecks.map((deck) => (
              <DeckCard key={deck.id} deck={deck} actions={deckActions(deck)} draggable={deck.permission === "owner"} onOpen={() => onOpen(deck.id)} />
            ))}
          </ul>
        ) : (
          query
              ? <EmptyState surface={false} icon={<Search />} title={t("gallery.noMatches")} />
              : <EmptyState surface={false} size="large" icon={<Presentation />} title={t("list.emptyTitle")} description={t("list.emptyDescription")} action={<Button variant="primary" icon={<Plus size={16} />} onClick={() => onCreate(current?.id ?? null)}>{t("list.create")}</Button>} />
        )}
      </LibraryFrame>
    </div>
  );
}
