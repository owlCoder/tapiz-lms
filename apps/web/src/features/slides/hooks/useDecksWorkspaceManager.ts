import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { deckService, deckFolderService } from "@tapizlabs/sdk/decks";
import type { Subject } from "../../../shared/models/Subject";
import { useToast } from "../../../shared/hooks/useToast";
import { createConcurrencyLimiter } from "../../../utils/concurrency";
import type {
  DeckFolderNodeDto, DeckNodeDto, DeckSharePermission, DeckTreeBucket, DeckTreeDto,
} from "../models";
import { deckTreeKey } from "./useDeckTree";
import type { DeckTreeActions } from "../components/tree/deckTreeTypes";
import type { DeckFolderNameDialogState } from "../components/dialogs/DeckFolderNameDialog";

/** Which subject section a tree row belongs to, so mutations hit the right subject's tree. */
export interface DeckSection {
  subject: Subject;
  mine: DeckTreeBucket;
  shared: DeckTreeBucket;
  isLoading: boolean;
}

/**
 * Share panel target.
 *
 * Deck-only on purpose: the backend can share a *folder* (write) but exposes no endpoint that lists
 * a folder's existing shares, so a folder share panel could grant access without ever being able to
 * show or revoke it. Folder sharing is therefore left out of the UI until that read side exists.
 */
export interface DeckShareTarget {
  id: number;
  title: string;
  subjectId: number;
  ownerAssistantId: number;
}

interface DeckDeleteTarget {
  id: number;
  title: string;
  subjectId: number;
}

interface FolderDeleteTarget {
  id: number;
  name: string;
  subjectId: number;
}

const EMPTY_BUCKET: DeckTreeBucket = { folders: [], decks: [] };

/*
 * Throttles the network fan-out across all subject deck-tree queries to at most 4 in flight,
 * regardless of how many subjects the user teaches. Each query keeps its own cache entry and
 * loading state; only the underlying request is queued.
 */
const treeFetchLimiter = createConcurrencyLimiter(4);

interface UseDecksWorkspaceManagerOptions {
  /** Called after a deck is created, so the workspace can open it in the editor. */
  onDeckCreated?: (deckId: number) => void;
  /** Called when the currently open deck is deleted, so the editor can close. */
  onDeckDeleted?: (deckId: number) => void;
}

/**
 * Orchestrates the multi-subject deck workspace: one tree query per subject, folder and deck
 * mutations, and the dialogs those mutations prompt for.
 *
 * The editor itself stays in `SlidesWorkspace`, because it hangs off a single active deck; this hook
 * only owns the navigation side of the split.
 */
export function useDecksWorkspaceManager(
  subjects: Subject[],
  options: UseDecksWorkspaceManagerOptions = {},
) {
  const { t } = useTranslation("slides");
  const { showToast } = useToast();
  const qc = useQueryClient();

  const treeQueries = useQueries({
    queries: subjects.map((subject) => ({
      queryKey: deckTreeKey(subject.id),
      queryFn: () => treeFetchLimiter(() => deckService.tree(subject.id).then((r) => r.data as DeckTreeDto)),
      staleTime: 15 * 1000,
    })),
  });

  const [shareTarget, setShareTarget] = useState<DeckShareTarget | null>(null);
  const [deckDeleteTarget, setDeckDeleteTarget] = useState<DeckDeleteTarget | null>(null);
  const [folderDeleteTarget, setFolderDeleteTarget] = useState<FolderDeleteTarget | null>(null);
  const [deletingDeckId, setDeletingDeckId] = useState<number | null>(null);
  const [nameDialog, setNameDialog] = useState<DeckFolderNameDialogState | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [pendingNameAction, setPendingNameAction] = useState<((value: string) => Promise<void>) | null>(null);

  const sections = useMemo<DeckSection[]>(() => subjects.map((subject, index) => {
    const query = treeQueries[index];
    const tree = query?.data;
    return {
      subject,
      mine: tree?.mine ?? EMPTY_BUCKET,
      shared: tree?.shared ?? EMPTY_BUCKET,
      isLoading: Boolean(query?.isLoading),
    };
    // treeQueries is a fresh array each render; the section list is cheap to rebuild and only
    // feeds rendering, so it intentionally recomputes with it.
  }), [subjects, treeQueries]);

  const isLoading = treeQueries.some((query) => query.isLoading);

  /** Subject a deck belongs to, resolved from the loaded trees, so the editor can scope mutations. */
  const subjectIdOfDeck = (deckId: number): number | null => {
    for (const section of sections) {
      if (section.mine.decks.some((deck) => deck.id === deckId)) return section.subject.id;
      if (section.shared.decks.some((deck) => deck.id === deckId)) return section.subject.id;
    }
    return null;
  };

  const invalidate = (subjectId: number) => qc.invalidateQueries({ queryKey: deckTreeKey(subjectId) });

  const run = async (fn: () => Promise<unknown>, okMsg?: string) => {
    try {
      await fn();
      if (okMsg) showToast(okMsg, true);
    } catch {
      showToast(t("errors.generic"), false);
    }
  };

  const closeNameDialog = () => {
    if (dialogBusy) return;
    setNameDialog(null);
    setPendingNameAction(null);
  };

  const openNameDialog = (state: DeckFolderNameDialogState, action: (value: string) => Promise<void>) => {
    setNameDialog(state);
    setPendingNameAction(() => action);
  };

  const submitNameDialog = async (value: string) => {
    if (!pendingNameAction) return;
    setDialogBusy(true);
    try {
      await pendingNameAction(value);
      setNameDialog(null);
      setPendingNameAction(null);
    } catch {
      showToast(t("errors.generic"), false);
    } finally {
      setDialogBusy(false);
    }
  };

  const createFolder = (subjectId: number, parentId: number | null) =>
    openNameDialog({ mode: "create", initialValue: "" }, async (name) => {
      await deckFolderService.create({ name, subjectId, parentId });
      await invalidate(subjectId);
      showToast(t("folders.created"), true);
    });

  const confirmDeleteFolder = async () => {
    if (!folderDeleteTarget) return;
    setDialogBusy(true);
    try {
      await deckFolderService.delete(folderDeleteTarget.id);
      await invalidate(folderDeleteTarget.subjectId);
      setFolderDeleteTarget(null);
      showToast(t("folders.deleted"), true);
    } catch {
      showToast(t("errors.generic"), false);
    } finally {
      setDialogBusy(false);
    }
  };

  const confirmDeleteDeck = async () => {
    if (!deckDeleteTarget || deletingDeckId !== null) return;
    setDeletingDeckId(deckDeleteTarget.id);
    try {
      await deckService.delete(deckDeleteTarget.id);
      await invalidate(deckDeleteTarget.subjectId);
      options.onDeckDeleted?.(deckDeleteTarget.id);
      setDeckDeleteTarget(null);
    } catch {
      showToast(t("errors.generic"), false);
    } finally {
      setDeletingDeckId(null);
    }
  };

  const createDeck = async (subjectId: number, folderId: number | null, title: string) => {
    const created = await deckService.create({ title, subjectId, folderId });
    await invalidate(subjectId);
    return created.data;
  };

  /**
   * Tree callbacks for one subject's bucket. `ownerActions` is decided by the tree itself.
   *
   * `onSelect` opens a deck and `onRequestCreate` starts the template gallery scoped to a folder;
   * both live in `SlidesWorkspace`, because they drive the editor rather than the tree.
   */
  const getActions = (
    subjectId: number,
    onSelect: (deckId: number) => void,
    onRequestCreate: (folderId: number | null) => void,
  ): DeckTreeActions => ({
    onSelect,
    onCreateDeckInFolder: (folder: DeckFolderNodeDto) => onRequestCreate(folder.id),
    onCreateFolderInFolder: (folder: DeckFolderNodeDto) => createFolder(subjectId, folder.id),
    onDuplicateDeck: (deck: DeckNodeDto) =>
      run(async () => {
        const copy = await deckService.duplicate(deck.id);
        await invalidate(subjectId);
        options.onDeckCreated?.(copy.data.id);
      }),
    onDeleteDeck: (deck: DeckNodeDto) =>
      setDeckDeleteTarget({ id: deck.id, title: deck.title || t("list.untitled"), subjectId }),
    onShareDeck: (deck: DeckNodeDto) =>
      setShareTarget({
        id: deck.id,
        title: deck.title,
        subjectId,
        ownerAssistantId: deck.ownerAssistantId,
      }),
    onRenameDeck: (deck: DeckNodeDto) =>
      openNameDialog({ mode: "rename-deck", initialValue: deck.title }, async (title) => {
        if (title === deck.title) return;
        await deckService.update(deck.id, { title });
        await invalidate(subjectId);
      }),
    onRenameFolder: (folder: DeckFolderNodeDto) =>
      openNameDialog({ mode: "rename", initialValue: folder.name }, async (name) => {
        if (name === folder.name) return;
        await deckFolderService.update(folder.id, { name });
        await invalidate(subjectId);
      }),
    onDeleteFolder: (folder: DeckFolderNodeDto) =>
      setFolderDeleteTarget({ id: folder.id, name: folder.name, subjectId }),
    onMoveDeck: (deck: DeckNodeDto, targetFolder: DeckFolderNodeDto) =>
      run(async () => {
        await deckService.move(deck.id, { subjectId, folderId: targetFolder.id, sortOrder: deck.sortOrder });
        await invalidate(subjectId);
      }, t("folders.moved")),
    onMoveDeckToRoot: (deck: DeckNodeDto) =>
      run(async () => {
        await deckService.move(deck.id, { subjectId, folderId: null, sortOrder: deck.sortOrder });
        await invalidate(subjectId);
      }, t("folders.moved")),
    onMoveFolder: (folder: DeckFolderNodeDto, targetFolder: DeckFolderNodeDto | null) =>
      run(async () => {
        await deckFolderService.move(folder.id, {
          subjectId,
          parentId: targetFolder?.id ?? null,
          sortOrder: folder.sortOrder,
        });
        await invalidate(subjectId);
      }, t("folders.moved")),
  });

  const submitShare = async (assistantId: number, permission: DeckSharePermission) => {
    if (!shareTarget) return;
    await deckService.share(shareTarget.id, assistantId, permission);
    await invalidate(shareTarget.subjectId);
  };

  const submitUnshare = async (assistantId: number) => {
    if (!shareTarget) return;
    await deckService.unshare(shareTarget.id, assistantId);
    await invalidate(shareTarget.subjectId);
  };

  return {
    sections,
    isLoading,
    subjectIdOfDeck,
    getActions,
    createDeck,
    createFolder,
    invalidate,
    deletingDeckId,
    deckDeleteTarget, setDeckDeleteTarget, confirmDeleteDeck,
    folderDeleteTarget, setFolderDeleteTarget, confirmDeleteFolder,
    nameDialog, closeNameDialog, submitNameDialog, dialogBusy,
    shareTarget, setShareTarget, submitShare, submitUnshare,
  };
}
