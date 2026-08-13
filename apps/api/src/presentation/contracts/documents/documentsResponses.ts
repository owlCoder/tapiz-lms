import { z } from "zod";

/** `subject` is accepted for backwards compatibility; current subject membership resolves to edit. */
const permission = z.enum(["owner", "edit", "view", "subject"]);
const sharePermission = z.enum(["view", "edit"]);

const footerAlign = z.enum(["left", "center", "right"]);

/** Mirrors `Domain/dto/documents/DocumentConfig.ts`'s `HeaderConfig`. */
const headerConfigSchema = z.object({
  universityName: z.string().optional(),
  facultyName: z.string().optional(),
  subjectName: z.string().optional(),
  academicYear: z.string().optional(),
});

/** Mirrors `Domain/dto/documents/DocumentConfig.ts`'s `FooterConfig`. */
const footerConfigSchema = z.object({
  customText: z.string().optional(),
  customTextAlign: footerAlign.optional(),
  showPageNumber: z.boolean().optional(),
  pageNumberAlign: footerAlign.optional(),
  pageNumberFormat: z.enum(["plain", "withTotal", "withLabel"]).optional(),
});

/** Mirrors `Domain/dto/documents/DocumentConfig.ts`'s `PageConfig`. */
const pageConfigSchema = z.object({
  orientation: z.enum(["portrait", "landscape"]).optional(),
  size: z.enum(["A4", "Letter"]).optional(),
  margin: z.enum(["normal", "narrow", "wide"]).optional(),
});

/**
 * Tiptap node/mark trees are recursive and not whitelisted at the wire-schema level (the
 * sanitizer in the service owns content-shape enforcement, per `UpdateDocumentDto`'s
 * "Raw, unsafe Tiptap content" comment) — mirrors `Domain/dto/documents/TiptapContent.ts`'s
 * `TiptapDoc` shape exactly (no `.passthrough()`, which would otherwise force an index
 * signature onto the inferred type and break assignability from the closed `TiptapDoc` interface).
 */
const tiptapDocSchema = z.object({ type: z.literal("doc"), content: z.array(z.unknown()) });

/** Mirrors `Domain/dto/documents/DocumentDto.ts`'s `DocumentDto`. */
export const documentSchema = z.object({
  id: z.int(),
  title: z.string(),
  subjectId: z.int(),
  folderId: z.int().nullable(),
  ownerAssistantId: z.int(),
  content: tiptapDocSchema,
  headerConfig: headerConfigSchema,
  footerConfig: footerConfigSchema,
  pageConfig: pageConfigSchema,
  sortOrder: z.int(),
  permission,
  editingByAssistantId: z.int().nullable(),
  editingExpiresAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Mirrors `Domain/dto/documents/DocumentDto.ts`'s `DocumentNodeDto` (lightweight tree node). */
const documentNodeSchema = z.object({
  id: z.int(),
  title: z.string(),
  folderId: z.int().nullable(),
  ownerAssistantId: z.int(),
  sortOrder: z.int(),
  permission,
  sharedByAssistantId: z.int().nullable(),
  /** Lease holder, or null when there is no live lease (expiry applied in SQL). */
  editingByAssistantId: z.int().nullable(),
  updatedAt: z.string(),
});

/** Mirrors `Domain/dto/documents/DocumentFolderDto.ts`'s `FolderNodeDto`. */
const folderNodeSchema = z.object({
  id: z.int(),
  name: z.string(),
  parentId: z.int().nullable(),
  assistantId: z.int(),
  sortOrder: z.int(),
  permission,
  sharedByAssistantId: z.int().nullable(),
});

/** Mirrors `Domain/dto/documents/DocumentTreeDto.ts`'s `DocumentTreeDto`. */
export const documentTreeSchema = z.object({
  subjectId: z.int(),
  mine: z.object({
    folders: z.array(folderNodeSchema),
    documents: z.array(documentNodeSchema),
  }),
  shared: z.object({
    folders: z.array(folderNodeSchema),
    documents: z.array(documentNodeSchema),
  }),
});

/** Mirrors `Domain/dto/documents/DocumentLeaseDto.ts`'s `DocumentLeaseDto`. */
export const documentLeaseSchema = z.object({
  sessionId: z.string(),
  byAssistantId: z.int(),
  expiresAt: z.string(),
});

/** Mirrors `Domain/dto/documents/DocumentShareDto.ts`'s `DocumentShareListItem`. */
export const documentShareListSchema = z.array(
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
 * Mirrors `Domain/models/documents/DocumentFolder.ts`'s `DocumentFolder` model, returned as-is (snake_case)
 * by the legacy folder create/update/move handlers — same leaky-but-pre-existing precedent as
 * `billingResponses.ts`'s `invoiceSchema` (the repository row goes straight to `c.json()`).
 */
export const documentFolderSchema = z.object({
  id: z.int(),
  subject_id: z.int(),
  parent_id: z.int().nullable(),
  name: z.string(),
  assistant_id: z.int(),
  sort_order: z.int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/**
 * Ably token request, forwarded verbatim to the browser SDK.
 *
 * Deliberately opaque: these are Ably's own signed fields and the client only hands them straight
 * back to Ably. Typed loosely on purpose so an Ably SDK change does not fail response validation on
 * a payload this API never interprets.
 */
export const realtimeTokenSchema = z.object({
  keyName: z.string(),
  timestamp: z.number(),
  nonce: z.string(),
  mac: z.string(),
  clientId: z.string().optional(),
  capability: z.string().optional(),
  ttl: z.number().optional(),
});

/** Mirrors `Domain/dto/documents/DocumentTemplateDto.ts`'s `DocumentTemplateListItem`. */
export const documentTemplateListItemSchema = z.object({
  id: z.int(),
  name: z.string(),
  description: z.string().nullable(),
  /** Null when the author's account was removed; `created_by` is ON DELETE SET NULL. */
  createdByName: z.string().nullable(),
  createdAt: z.string(),
});

export const documentTemplateListSchema = z.array(documentTemplateListItemSchema);

/** Mirrors `DocumentTemplateDetail` — the list item plus the body, returned when applying one. */
export const documentTemplateDetailSchema = documentTemplateListItemSchema.extend({
  content: tiptapDocSchema,
  headerConfig: headerConfigSchema,
  footerConfig: footerConfigSchema,
  pageConfig: pageConfigSchema,
});
