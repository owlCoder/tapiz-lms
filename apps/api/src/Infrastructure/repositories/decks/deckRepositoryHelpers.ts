import type { Deck } from "../../../Domain/models/documents/Deck";
import type { DeckTreeDto } from "../../../Domain/dto/decks/DeckTreeDto";
import type { SharePermission } from "../../../Domain/dto/decks/DeckPermission";
import type { DeckContent, DeckConfig } from "../../../Domain/dto/decks/DeckContent";
import type { DeckLeaseRow } from "../../../Domain/repositories/deck/IDeckRepository";
import { Deck as DeckModel } from "../../../Domain/models/documents/Deck";
import { EMPTY_DECK_CONTENT } from "../../../Domain/dto/decks/DeckContent";
import { decks } from "../../db/schema";

export type DeckRow = typeof decks.$inferSelect;

export function mapDeckRow(row: DeckRow): Deck {
  return Object.assign(new DeckModel(), {
    id: row.id,
    title: row.title,
    subject_id: row.subject_id,
    folder_id: row.folder_id,
    owner_assistant_id: row.owner_assistant_id,
    slides: (row.slides ?? EMPTY_DECK_CONTENT) as DeckContent,
    deck_config: (row.deck_config ?? {}) as DeckConfig,
    sort_order: row.sort_order,
    editing_session_id: row.editing_session_id,
    editing_by_assistant_id: row.editing_by_assistant_id,
    editing_expires_at: row.editing_expires_at,
    locked_at: row.locked_at,
    locked_by_assistant_id: row.locked_by_assistant_id,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export function toDeckLeaseRow(row: DeckRow): DeckLeaseRow {
  return {
    editingSessionId: row.editing_session_id!,
    editingByAssistantId: row.editing_by_assistant_id!,
    editingExpiresAt: row.editing_expires_at!,
  };
}

export function buildDeckUpdates(fields: Partial<{
  title: string;
  slides: unknown;
  deckConfig: unknown;
}>): Partial<typeof decks.$inferInsert> {
  const updates: Partial<typeof decks.$inferInsert> = { updatedAt: new Date() };
  if (fields.title !== undefined) updates.title = fields.title;
  if (fields.slides !== undefined) updates.slides = fields.slides as DeckContent;
  if (fields.deckConfig !== undefined) updates.deck_config = fields.deckConfig as DeckConfig;
  return updates;
}

export function strongestSharedPermission(
  direct: SharePermission | undefined,
  viaFolder: SharePermission | undefined,
): SharePermission | undefined {
  if (direct === "edit" || viaFolder === "edit") return "edit";
  if (direct === "view" || viaFolder === "view") return "view";
  return undefined;
}

export function buildDeckTree(
  subjectId: number,
  assistantId: number,
  folderRows: Array<{
    id: number;
    name: string;
    parent_id: number | null;
    assistant_id: number;
    sort_order: number;
  }>,
  deckRows: Array<{
    id: number;
    title: string;
    folder_id: number | null;
    owner_assistant_id: number;
    sort_order: number;
    slide_count: number;
    theme_id: string | null;
    locked_at: Date | null;
    /** Lease holder, already NULLed out by the query when the lease has expired. */
    editing_by_assistant_id: number | null;
    updatedAt: Date;
  }>,
  folderShareRows: Array<{
    folder_id: number | null;
    permission: string;
    shared_by: number;
  }>,
  deckShareRows: Array<{
    deck_id: number | null;
    permission: string;
    shared_by: number;
  }>,
): DeckTreeDto {
  const sharedFolder = new Map<number, SharePermission>();
  const sharedDeck = new Map<number, SharePermission>();
  const sharedByFolder = new Map<number, number>();
  const sharedByDeck = new Map<number, number>();

  for (const share of folderShareRows) {
    if (share.folder_id !== null) {
      sharedFolder.set(share.folder_id, share.permission as SharePermission);
      sharedByFolder.set(share.folder_id, share.shared_by);
    }
  }
  for (const share of deckShareRows) {
    if (share.deck_id !== null) {
      sharedDeck.set(share.deck_id, share.permission as SharePermission);
      sharedByDeck.set(share.deck_id, share.shared_by);
    }
  }

  /*
   * Folders nest two levels, and a share on a parent folder covers everything beneath it. All
   * folder rows for the subject are already in memory here, so the inherited grant is resolved by
   * walking `parent_id` upward rather than with another query. Without this, a deck in a subfolder
   * of a shared folder was omitted from the tree while `findFolderShareForDeck` would happily grant
   * access to it — the list and the access check disagreed.
   */
  const parentOf = new Map<number, number | null>(folderRows.map((f) => [f.id, f.parent_id]));

  /** Nearest ancestor (including `folderId` itself) carrying a share, with its grant. */
  function inheritedFolderShare(
    folderId: number,
  ): { permission: SharePermission; fromFolderId: number } | undefined {
    let current: number | null = folderId;
    const guard = new Set<number>();
    while (current !== null && !guard.has(current)) {
      guard.add(current);
      const permission = sharedFolder.get(current);
      if (permission) return { permission, fromFolderId: current };
      current = parentOf.get(current) ?? null;
    }
    return undefined;
  }

  const tree: DeckTreeDto = {
    subjectId,
    mine: { folders: [], decks: [] },
    shared: { folders: [], decks: [] },
  };

  for (const folder of folderRows) {
    if (folder.assistant_id === assistantId) {
      tree.mine.folders.push({
        id: folder.id,
        name: folder.name,
        parentId: folder.parent_id,
        assistantId: folder.assistant_id,
        sortOrder: folder.sort_order,
        permission: "owner",
        sharedByAssistantId: null,
      });
      continue;
    }
    // Subject membership grants edit access to every deck, so its folder path must be visible too.
    // Otherwise decks inside an unshared colleague-owned folder keep that hidden `folderId` and
    // disappear from every finder level even though the subject row still counts them. An explicit
    // folder share continues to win and may deliberately narrow the subtree to view-only.
    const inherited = inheritedFolderShare(folder.id);
    tree.shared.folders.push({
      id: folder.id,
      name: folder.name,
      parentId: folder.parent_id,
      assistantId: folder.assistant_id,
      sortOrder: folder.sort_order,
      permission: inherited?.permission ?? "edit",
      sharedByAssistantId: inherited
        ? (sharedByFolder.get(inherited.fromFolderId) ?? null)
        : null,
    });
  }

  for (const deck of deckRows) {
    if (deck.owner_assistant_id === assistantId) {
      tree.mine.decks.push({
        id: deck.id,
        title: deck.title,
        folderId: deck.folder_id,
        ownerAssistantId: deck.owner_assistant_id,
        sortOrder: deck.sort_order,
        permission: "owner",
        sharedByAssistantId: null,
        slideCount: deck.slide_count,
        themeId: deck.theme_id,
        locked: deck.locked_at !== null,
        editingByAssistantId: deck.editing_by_assistant_id,
        updatedAt: deck.updatedAt,
      });
      continue;
    }

    const direct = sharedDeck.get(deck.id);
    const inheritedForDeck = deck.folder_id !== null ? inheritedFolderShare(deck.folder_id) : undefined;
    // No share of any kind still lists the deck, at the implicit `edit` level: the caller is an
    // assistant on this subject (that is the only way this subject's tree is reachable), and the
    // access policy grants subject members edit access if they open it. Listing it keeps the tree
    // and `resolvePermission` telling the same story.
    const permission = strongestSharedPermission(direct, inheritedForDeck?.permission) ?? "edit";

    const fromDirect = direct === permission;
    tree.shared.decks.push({
      id: deck.id,
      title: deck.title,
      folderId: deck.folder_id,
      ownerAssistantId: deck.owner_assistant_id,
      sortOrder: deck.sort_order,
      permission,
      sharedByAssistantId: fromDirect
        ? (sharedByDeck.get(deck.id) ?? null)
        : (inheritedForDeck ? sharedByFolder.get(inheritedForDeck.fromFolderId) ?? null : null),
      slideCount: deck.slide_count,
      themeId: deck.theme_id,
      locked: deck.locked_at !== null,
      editingByAssistantId: deck.editing_by_assistant_id,
      updatedAt: deck.updatedAt,
    });
  }

  return tree;
}
