import type { UserRole } from "../types";

/**
 * A registered passkey (#155).
 *
 * `publicKey` and `credentialId` are base64url strings at this boundary rather than Uint8Array:
 * they cross the repository, the service and (for `credentialId`) the wire, and keeping one
 * representation end-to-end avoids the encode/decode mistakes that make a credential silently
 * unverifiable.
 */
export interface WebauthnCredential {
  id: number;
  userId: number;
  role: UserRole;
  credentialId: string;
  publicKey: string;
  counter: number;
  aaguid: string | null;
  label: string;
  deviceType: string | null;
  backedUp: boolean;
  transports: string[];
  createdAt: Date;
  lastUsedAt: Date | null;
}

/** What the owner is shown when managing their keys. Never includes verification material. */
export interface WebauthnCredentialSummary {
  id: number;
  label: string;
  deviceType: string | null;
  backedUp: boolean;
  createdAt: Date;
  lastUsedAt: Date | null;
}

export function toCredentialSummary(c: WebauthnCredential): WebauthnCredentialSummary {
  return {
    id: c.id,
    label: c.label,
    deviceType: c.deviceType,
    backedUp: c.backedUp,
    createdAt: c.createdAt,
    lastUsedAt: c.lastUsedAt,
  };
}
