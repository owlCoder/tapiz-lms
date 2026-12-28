import { z } from "zod";

export const visibilitySchema = z.enum(["private", "public"]).default("private");

export const initUploadSchema = z.object({
  scope: z.string().min(1).max(500),
  folder: z.string().max(500).optional(),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(255),
  size: z.number().int().positive(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i, "sha256 must be a 64-char hex digest"),
  actor: z.string().min(1).max(255),
  visibility: visibilitySchema.optional(),
});
export type InitUploadInput = z.infer<typeof initUploadSchema>;

export const completeUploadSchema = z.object({
  parts: z
    .array(
      z.object({
        partNumber: z.number().int().positive(),
        etag: z.string().min(1),
      }),
    )
    .optional(),
});
export type CompleteUploadInput = z.infer<typeof completeUploadSchema>;

export const patchFileSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  metadata: z.record(z.unknown()).optional(),
  addTags: z.array(z.string().min(1).max(64)).optional(),
  removeTags: z.array(z.string().min(1).max(64)).optional(),
  visibility: visibilitySchema.optional(),
  folderPath: z.string().max(500).optional(),
});
export type PatchFileInput = z.infer<typeof patchFileSchema>;

export const listFilesQuerySchema = z.object({
  scope: z.string().min(1),
  folder: z.string().optional(),
  tag: z.string().optional(),
  q: z.string().optional(),
  deleted: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  /** Also list files in every scope below `scope` (`scope/...`), as scopeMatches allows. */
  descendants: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional().default(50),
});
export type ListFilesQuery = z.infer<typeof listFilesQuerySchema>;
