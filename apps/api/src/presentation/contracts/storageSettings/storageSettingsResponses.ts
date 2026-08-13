import { z } from "zod";

export const storageSettingsStatusResultSchema = z.object({
  byosStorageEnabled: z.boolean(),
  byosStorageProviderId: z.string().nullable(),
});
