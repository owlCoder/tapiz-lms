import { z } from "zod";

export const listFoldersQuerySchema = z.object({
  accountId: z.coerce.number().int().positive(),
});

export type ListFoldersQuery = z.infer<typeof listFoldersQuerySchema>;
