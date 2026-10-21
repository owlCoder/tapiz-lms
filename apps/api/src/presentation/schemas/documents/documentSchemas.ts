import { z } from "zod";

const id = z.coerce.number().int().positive();

/** Tiptap content payload cap: 512 KB (decision 12). Rejected with 400 when exceeded. */
const MAX_CONTENT_BYTES = 512 * 1024;

const tiptapDoc = z
  .object({ type: z.literal("doc"), content: z.array(z.unknown()).default([]) })
  .passthrough()
  .refine(
    (doc) => Buffer.byteLength(JSON.stringify(doc), "utf8") <= MAX_CONTENT_BYTES,
    { message: "Sadržaj dokumenta je prevelik (max 512 KB)" },
  );

const headerConfig = z.object({
  universityName: z.string().max(200).optional(),
  facultyName:    z.string().max(200).optional(),
  subjectName:    z.string().max(200).optional(),
  academicYear:   z.string().max(20).optional(),
}).strict();

const footerAlign = z.enum(["left", "center", "right"]);

const footerConfig = z.object({
  customText:       z.string().max(300).optional(),
  customTextAlign:  footerAlign.optional(),
  showPageNumber:   z.boolean().optional(),
  pageNumberAlign:  footerAlign.optional(),
  pageNumberFormat: z.enum(["plain", "withTotal", "withLabel"]).optional(),
}).strict();

const pageConfig = z.object({
  orientation: z.enum(["portrait", "landscape"]).optional(),
  size:        z.enum(["A4", "Letter"]).optional(),
  margin:      z.enum(["normal", "narrow", "wide"]).optional(),
}).strict();

const permission = z.enum(["view", "edit"]);

// --- params ---
export const documentIdParamSchema = z.object({ id });
export const subjectIdParamSchema = z.object({ subjectId: id });
export const folderIdParamSchema = z.object({ id });
export const documentShareParamSchema = z.object({ id, assistantId: id });
export const folderShareParamSchema = z.object({ id, assistantId: id });

// --- documents ---
export const createDocumentSchema = z.object({
  title:     z.string().min(1).max(300),
  subjectId: z.number().int().positive(),
  folderId:  z.number().int().positive().nullable().optional(),
  /* Optional starter body (template). Content set here needs no edit lease: the document is new, so
     nobody can hold one yet. Same size cap and sanitization as an update. */
  content:   tiptapDoc.optional(),
});

export const updateDocumentSchema = z.object({
  title:            z.string().min(1).max(300).optional(),
  content:          tiptapDoc.optional(),
  headerConfig:     headerConfig.optional(),
  footerConfig:     footerConfig.optional(),
  pageConfig:       pageConfig.optional(),
  editingSessionId: z.string().uuid().optional(),
  baseContentVersion: z.number().int().min(0).optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Nema izmena" })
  // A body write must say which version it builds on, or a stale editor could overwrite a newer save.
  .refine((v) => v.content === undefined || v.baseContentVersion !== undefined, {
    message: "baseContentVersion je obavezan uz sadržaj", path: ["baseContentVersion"],
  });

export const moveDocumentSchema = z.object({
  subjectId: z.number().int().positive(),
  folderId:  z.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const duplicateDocumentSchema = z.object({
  title: z.string().min(1).max(300).optional(),
});

// --- lease ---
export const acquireLeaseSchema = z.object({ sessionId: z.string().uuid() });
export const refreshLeaseSchema = z.object({ sessionId: z.string().uuid() });
export const releaseLeaseSchema = z.object({ sessionId: z.string().uuid() });

// --- shares ---
export const shareDocumentSchema = z.object({
  assistantId: z.number().int().positive(),
  permission,
});
export const shareFolderSchema = shareDocumentSchema;

// --- folders ---
export const createFolderSchema = z.object({
  name:      z.string().min(1).max(200),
  subjectId: z.number().int().positive(),
  parentId:  z.number().int().positive().nullable().optional(),
});

export const updateFolderSchema = z.object({
  name:      z.string().min(1).max(200).optional(),
  sortOrder: z.number().int().min(0).optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Nema izmena" });

export const moveFolderSchema = z.object({
  subjectId: z.number().int().positive(),
  parentId:  z.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

// --- templates (faculty-authored "save as template") ---
export const createDocumentTemplateSchema = z.object({
  documentId:  z.number().int().positive(),
  name:        z.string().min(1).max(200),
  description: z.string().max(500).optional(),
});

export const updateDocumentTemplateSchema = z.object({
  name:        z.string().min(1).max(200).optional(),
  // Nullable so the description can be cleared, not just changed.
  description: z.string().max(500).nullable().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Nema izmena" });

export const templateIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

