import { z } from "zod";

export const setQuotaSchema = z.object({
  limitBytes: z.number().int().positive(),
  softThresholdPct: z.number().int().min(1).max(100).optional().default(80),
});
export type SetQuotaInput = z.infer<typeof setQuotaSchema>;

export const setFileTypePolicySchema = z.object({
  allowedExt: z.array(z.string().min(1).max(20)).min(1),
  allowedMime: z.array(z.string().min(1).max(255)).min(1),
});
export type SetFileTypePolicyInput = z.infer<typeof setFileTypePolicySchema>;

export const setLifecyclePolicySchema = z.object({
  scopePrefix: z.string().min(0).max(500),
  rule: z.discriminatedUnion("type", [
    z.object({ type: z.literal("expire_after_days"), days: z.number().int().positive() }),
    z.object({ type: z.literal("max_versions"), maxVersions: z.number().int().positive() }),
    z.object({ type: z.literal("purge_deleted"), afterDays: z.number().int().positive() }),
  ]),
  enabled: z.boolean().optional().default(true),
});
export type SetLifecyclePolicyInput = z.infer<typeof setLifecyclePolicySchema>;

export const setRetentionPolicySchema = z.object({
  scopePrefix: z.string().min(0).max(500),
  minRetainDays: z.number().int().positive().optional(),
  legalHold: z.boolean().optional().default(false),
  expiresAt: z.string().datetime().optional(),
});
export type SetRetentionPolicyInput = z.infer<typeof setRetentionPolicySchema>;

export const createMigrationSchema = z.object({
  fromProviderId: z.string().min(1),
  toProviderId: z.string().min(1),
  scopePrefix: z.string().optional(),
});
export type CreateMigrationInput = z.infer<typeof createMigrationSchema>;

const byosCredentialsSchema = z.object({
  accessKeyId: z.string().min(1),
  secretAccessKey: z.string().min(1),
});

// Exactly one credential source: `credentialsRef` (Tapiz-owned, env-var name)
// XOR `credentials` (BYOS, plaintext-in-transit-over-TLS, encrypted at rest
// before storage — see credentialCrypto.ts, decrypted only in ProviderRegistry).
export const createProviderSchema = z
  .object({
    id: z.string().min(1).max(100),
    kind: z.literal("s3"),
    endpoint: z.string().min(1),
    region: z.string().min(1),
    bucket: z.string().min(1),
    credentialsRef: z.string().min(1).optional(),
    credentials: byosCredentialsSchema.optional(),
    isDefault: z.boolean().optional().default(false),
    isByos: z.boolean().optional().default(false),
  })
  .refine((v) => Boolean(v.credentialsRef) !== Boolean(v.credentials), {
    message: "Provide exactly one of credentialsRef or credentials",
  });
export type CreateProviderInput = z.infer<typeof createProviderSchema>;

export const updateProviderSchema = z.object({
  endpoint: z.string().min(1).optional(),
  region: z.string().min(1).optional(),
  bucket: z.string().min(1).optional(),
  credentialsRef: z.string().min(1).optional(),
  credentials: byosCredentialsSchema.optional(),
  isDefault: z.boolean().optional(),
});
export type UpdateProviderInput = z.infer<typeof updateProviderSchema>;

export const setProviderScopeBindingSchema = z.object({
  providerId: z.string().min(1),
});
export type SetProviderScopeBindingInput = z.infer<typeof setProviderScopeBindingSchema>;

export const setProviderLimitSchema = z.object({
  storageBytesLimit: z.number().int().positive().nullable().optional(),
  classAOpsLimit: z.number().int().positive().nullable().optional(),
  classBOpsLimit: z.number().int().positive().nullable().optional(),
  softThresholdPct: z.number().int().min(1).max(100).optional(),
});
export type SetProviderLimitInput = z.infer<typeof setProviderLimitSchema>;

export const scanResultSchema = z.object({
  fileId: z.string().uuid(),
  status: z.enum(["clean", "infected"]),
  detail: z.record(z.unknown()).optional(),
});
export type ScanResultInput = z.infer<typeof scanResultSchema>;
