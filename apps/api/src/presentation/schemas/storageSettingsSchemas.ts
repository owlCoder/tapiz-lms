import { z } from "zod";

export const enableByosStorageSchema = z.object({
  endpoint: z.string().trim().min(1).max(500),
  region: z.string().trim().min(1).max(100),
  bucket: z.string().trim().min(1).max(255),
  accessKeyId: z.string().trim().min(1).max(500),
  secretAccessKey: z.string().trim().min(1).max(500),
  /** If true, also enqueues a Phase 3 migration of existing files to the new bucket (see providerMigrationService.ts in tapiz-services/storage). */
  migrateExisting: z.boolean().optional().default(false),
});
