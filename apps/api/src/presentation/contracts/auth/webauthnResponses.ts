import { z } from "zod";

const dateLike = z.string();

/**
 * What a passkey owner sees when managing their keys. Carries no verification material: the public
 * key and credential ID never need to reach the UI, so they are not sent.
 */
export const webauthnCredentialSchema = z.object({
  id: z.number().int(),
  label: z.string(),
  deviceType: z.string().nullable(),
  backedUp: z.boolean(),
  createdAt: dateLike,
  lastUsedAt: dateLike.nullable(),
});

export const webauthnCredentialListSchema = z.array(webauthnCredentialSchema);

/**
 * The browser consumes these options verbatim, and their exact shape is owned by the WebAuthn spec
 * and `@simplewebauthn`. Modelling every field here would duplicate that definition and drift from
 * it on every library upgrade, so the envelope stays open.
 */
export const webauthnOptionsSchema = z.object({
  challenge: z.string(),
}).passthrough();
