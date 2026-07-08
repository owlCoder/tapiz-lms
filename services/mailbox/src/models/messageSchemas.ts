import { z } from "zod";

export const syncMessagesSchema = z.object({
  accountId: z.number().int().positive(),
  folderId: z.number().int().positive(),
});

export type SyncMessagesInput = z.infer<typeof syncMessagesSchema>;

export const listMessagesQuerySchema = z.object({
  accountId: z.coerce.number().int().positive(),
  folderId: z.coerce.number().int().positive(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export type ListMessagesQuery = z.infer<typeof listMessagesQuerySchema>;

export const messageRefQuerySchema = z.object({
  accountId: z.coerce.number().int().positive(),
  folderId: z.coerce.number().int().positive(),
});

export type MessageRefQuery = z.infer<typeof messageRefQuerySchema>;

export const deleteMessageQuerySchema = messageRefQuerySchema.extend({
  permanent: z.coerce.boolean().optional().default(false),
});

export type DeleteMessageQuery = z.infer<typeof deleteMessageQuerySchema>;

export const setFlagsSchema = z.object({
  seen: z.boolean().optional(),
  flagged: z.boolean().optional(),
});

export type SetFlagsInput = z.infer<typeof setFlagsSchema>;
