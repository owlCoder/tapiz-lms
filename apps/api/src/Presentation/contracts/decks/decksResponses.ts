import { z } from "zod";

/** `subject` = implicit read-only access from teaching the subject; see DeckPermission.ts. */
const permission = z.enum(["owner", "edit", "view", "subject"]);
const sharePermission = z.enum(["view", "edit"]);

/**
 * Slide element/deck bodies are structural trees validated on the REQUEST side by
 * `deckSchemas.ts` (strict, discriminated, `data:`-URL-proof) and re-checked by the
 * service sanitizer. On the RESPONSE side they are mirrored loosely on purpose: a
 * strict mirror here would have to duplicate the whole element union, and any drift
 * between the two copies would turn a valid deck into a 500 from `respond()`.
 * Same precedent as `documentsResponses.ts`'s `tiptapDocSchema`.
 */
const deckContentSchema = z.object({
  version: z.int(),
  slides: z.array(z.unknown()),
});

/** Mirrors `Domain/dto/decks/DeckContent.ts`'s `DeckConfig`. */
const deckConfigSchema = z.object({
  background: z.unknown().optional(),
  fontFamily: z.string().optional(),
  accentColor: z.string().optional(),
  themeId: z.string().optional(),
});

/** Mirrors `Domain/dto/decks/DeckDto.ts`'s `DeckDto`. */
export const deckSchema = z.object({
  id: z.int(),
  title: z.string(),
  subjectId: z.int(),
  folderId: z.int().nullable(),
  ownerAssistantId: z.int(),
  slides: deckContentSchema,
  deckConfig: deckConfigSchema,
  sortOrder: z.int(),
  permission,
  editingByAssistantId: z.int().nullable(),
  editingExpiresAt: z.string().nullable(),
  locked: z.boolean(),
  lockedAt: z.string().nullable(),
  lockedByAssistantId: z.int().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Mirrors `Domain/dto/decks/DeckDto.ts`'s `DeckNodeDto` (lightweight tree node). */
const deckNodeSchema = z.object({
  id: z.int(),
  title: z.string(),
  folderId: z.int().nullable(),
  ownerAssistantId: z.int(),
  sortOrder: z.int(),
  permission,
  sharedByAssistantId: z.int().nullable(),
  slideCount: z.int(),
  themeId: z.string().nullable(),
  locked: z.boolean(),
  /** Lease holder, or null when there is no live lease (expiry applied in SQL). */
  editingByAssistantId: z.int().nullable(),
  updatedAt: z.string(),
});

/** Mirrors `Domain/dto/decks/DeckFolderDto.ts`'s `DeckFolderNodeDto`. */
const deckFolderNodeSchema = z.object({
  id: z.int(),
  name: z.string(),
  parentId: z.int().nullable(),
  assistantId: z.int(),
  sortOrder: z.int(),
  permission,
  sharedByAssistantId: z.int().nullable(),
});

/** Mirrors `Domain/dto/decks/DeckTreeDto.ts`'s `DeckTreeDto`. */
export const deckTreeSchema = z.object({
  subjectId: z.int(),
  mine: z.object({
    folders: z.array(deckFolderNodeSchema),
    decks: z.array(deckNodeSchema),
  }),
  shared: z.object({
    folders: z.array(deckFolderNodeSchema),
    decks: z.array(deckNodeSchema),
  }),
});

/** Mirrors `Domain/dto/decks/DeckLeaseDto.ts`'s `DeckLeaseDto`. */
export const deckLeaseSchema = z.object({
  sessionId: z.string(),
  byAssistantId: z.int(),
  expiresAt: z.string(),
});

/** Mirrors `Domain/dto/decks/DeckShareDto.ts`'s `DeckSharedUnseenCountDto`. */
export const deckSharedUnseenCountSchema = z.object({
  count: z.int(),
});

/** Mirrors `Domain/dto/decks/DeckShareDto.ts`'s `DeckShareListItem`. */
export const deckShareListSchema = z.array(
  z.object({
    assistantId: z.int(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.string(),
    permission: sharePermission,
  }),
);

/** Bare `{ ok: true }` ack body used by delete/release-lease/unshare/mark-seen handlers. */
export const okResultSchema = z.object({ ok: z.literal(true) });

/**
 * Mirrors `Domain/models/DeckFolder.ts`, returned as-is (snake_case) by the folder
 * create/update/move handlers — same precedent as `documentFolderSchema`.
 */
export const deckFolderSchema = z.object({
  id: z.int(),
  subject_id: z.int(),
  parent_id: z.int().nullable(),
  name: z.string(),
  assistant_id: z.int(),
  sort_order: z.int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
