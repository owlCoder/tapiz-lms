import type { Deck } from "../../../Domain/models/Deck";
import type { DeckTreeDto } from "../../../Domain/dto/decks/DeckTreeDto";
import type { SharePermission } from "../../../Domain/dto/decks/DeckPermission";
import type { DeckContent, DeckConfig } from "../../../Domain/dto/decks/DeckContent";
import type { DeckLeaseRow } from "../../../Domain/repositories/deck/IDeckRepository";
import { Deck as DeckModel } from "../../../Domain/models/Deck";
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
    if (sharedFolder.has(folder.id)) {
      tree.shared.folders.push({
        id: folder.id,
        name: folder.name,
        parentId: folder.parent_id,
        assistantId: folder.assistant_id,
        sortOrder: folder.sort_order,
        permission: sharedFolder.get(folder.id) === "edit" ? "edit" : "view",
        sharedByAssistantId: sharedByFolder.get(folder.id) ?? null,
      });
    }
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
        updatedAt: deck.updatedAt,
      });
      continue;
    }

    const direct = sharedDeck.get(deck.id);
    const viaFolder = deck.folder_id !== null ? sharedFolder.get(deck.folder_id) : undefined;
    const permission = strongestSharedPermission(direct, viaFolder);
    if (!permission) continue;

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
        : (deck.folder_id !== null ? sharedByFolder.get(deck.folder_id) ?? null : null),
      slideCount: deck.slide_count,
      themeId: deck.theme_id,
      locked: deck.locked_at !== null,
      updatedAt: deck.updatedAt,
    });
  }

  return tree;
}
