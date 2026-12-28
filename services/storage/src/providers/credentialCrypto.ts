/**
 * Envelope encryption for tenant-supplied (BYOS) provider credentials.
 *
 * Tapiz-owned providers keep using `credentials_ref` (an env var NAME,
 * resolved at deploy time via Vercel env vars — see ProviderRegistry.ts).
 * That model doesn't work for an institution's OWN access key/secret: there's
 * no per-tenant Vercel env var to add, and it isn't self-service rotatable.
 *
 * For BYOS providers, the access key/secret are encrypted at rest (AES-256-GCM)
 * under a single master key (`PROVIDER_CREDENTIALS_ENCRYPTION_KEY`, 32 raw
 * bytes, base64) held only in the storage service's own env — never sent to
 * or readable by LMS. Decryption happens only inside ProviderRegistry, right
 * before constructing the S3 client; the ciphertext is what's stored in
 * `storage_providers.credentials_ciphertext`.
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGO = "aes-256-gcm";
const IV_LENGTH = 12; // recommended for GCM

function masterKey(): Buffer {
  const raw = process.env.PROVIDER_CREDENTIALS_ENCRYPTION_KEY;
  if (!raw) throw new Error("Missing required env variable: PROVIDER_CREDENTIALS_ENCRYPTION_KEY");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("PROVIDER_CREDENTIALS_ENCRYPTION_KEY must decode to exactly 32 bytes");
  return key;
}

export interface ProviderCredentials {
  accessKeyId: string;
  secretAccessKey: string;
}

/** Encrypts credentials into a single base64 blob: iv || authTag || ciphertext. */
export function encryptCredentials(creds: ProviderCredentials): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGO, masterKey(), iv);
  const plaintext = Buffer.from(JSON.stringify(creds), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, ciphertext]).toString("base64");
}

export function decryptCredentials(blob: string): ProviderCredentials {
  const buf = Buffer.from(blob, "base64");
  const iv = buf.subarray(0, IV_LENGTH);
  const authTag = buf.subarray(IV_LENGTH, IV_LENGTH + 16);
  const ciphertext = buf.subarray(IV_LENGTH + 16);
  const decipher = createDecipheriv(ALGO, masterKey(), iv);
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(plaintext.toString("utf8")) as ProviderCredentials;
}
