import { randomBytes, createCipheriv, createDecipheriv } from "crypto";

/**
 * AES-256-GCM helpers for encrypting IMAP/SMTP credentials at rest.
 *
 * Wire format: the stored blob is base64(iv) + "." + base64(authTag) + "." +
 * base64(ciphertext) — three dot-joined base64 segments in one string. Kept
 * as separate segments (rather than one concatenated buffer) so the format
 * is easy to inspect/debug without re-deriving offsets.
 *
 * `MAILBOX_CRED_KEY` must decode (base64 or hex) to exactly 32 bytes (AES-256).
 * This module never logs the plaintext or the key.
 */

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // recommended IV length for GCM

/**
 * Parses MAILBOX_CRED_KEY from env into a 32-byte key buffer. Accepts
 * base64 or hex encoding. Throws if missing or not exactly 32 bytes —
 * callers should invoke this at startup so the process fails fast.
 */
export function loadCredKey(rawValue: string | undefined): Buffer {
  if (!rawValue || rawValue.trim().length === 0) {
    throw new Error(
      "MAILBOX_CRED_KEY is not set — required for credential encryption",
    );
  }

  const trimmed = rawValue.trim();
  const isHex = /^[0-9a-fA-F]+$/.test(trimmed) && trimmed.length === 64;
  const key = isHex ? Buffer.from(trimmed, "hex") : Buffer.from(trimmed, "base64");

  if (key.length !== 32) {
    throw new Error(
      `MAILBOX_CRED_KEY must decode to exactly 32 bytes (got ${key.length}); ` +
        "generate with: openssl rand -base64 32",
    );
  }

  return key;
}

export function encryptCredentials(plaintext: string, key: Buffer): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    iv.toString("base64"),
    authTag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(".");
}

export function decryptCredentials(blob: string, key: Buffer): string {
  const parts = blob.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed credentials blob");
  }
  const [ivB64, authTagB64, ciphertextB64] = parts;
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(authTagB64, "base64");
  const ciphertext = Buffer.from(ciphertextB64, "base64");

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return plaintext.toString("utf8");
}

export interface StoredCredentials {
  imapPassword: string;
  smtpPassword?: string;
}

export function encryptStoredCredentials(
  creds: StoredCredentials,
  key: Buffer,
): string {
  return encryptCredentials(JSON.stringify(creds), key);
}

export function decryptStoredCredentials(
  blob: string,
  key: Buffer,
): StoredCredentials {
  return JSON.parse(decryptCredentials(blob, key)) as StoredCredentials;
}
