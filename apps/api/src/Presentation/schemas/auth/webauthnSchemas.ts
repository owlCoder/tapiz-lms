import { z } from "zod";

/**
 * The registration/assertion payloads are passed through to `@simplewebauthn/server`, which does
 * the real structural validation as part of verification. Zod's job here is only to reject
 * obviously wrong shapes at the edge, so an empty object never reaches the verifier.
 */
const webauthnResponseSchema = z.object({
  id: z.string().min(1),
  rawId: z.string().min(1),
  type: z.literal("public-key"),
  response: z.record(z.string(), z.unknown()),
  clientExtensionResults: z.record(z.string(), z.unknown()).optional(),
  authenticatorAttachment: z.string().optional(),
}).passthrough();

export const webauthnRegisterFinishSchema = z.object({
  // Shown in the key list so a person with several keys can tell them apart when revoking one.
  label: z.string().trim().min(1).max(100),
  credential: webauthnResponseSchema,
});

export const webauthnLoginFinishSchema = z.object({
  /** Identifies which server-held challenge this assertion answers. */
  handle: z.string().min(1).max(64),
  assertion: webauthnResponseSchema,
});

export const webauthnCredentialIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
