import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

function key(): Buffer {
  const configured = process.env.SIS_SYNC_ENCRYPTION_KEY ?? process.env.INTEGRATION_SECRET_KEY;
  if (!configured) throw new Error("SIS_SYNC_ENCRYPTION_KEY is not configured");
  return createHash("sha256").update(configured).digest();
}

/** Encrypts credentials as iv:ciphertext:authTag. Plaintext is never returned to callers. */
export function encryptSisCredentials(value: Record<string, string> | null | undefined): string | null {
  if (!value || Object.keys(value).length === 0) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, ciphertext, tag].map((part) => part.toString("base64url")).join(":");
}

export function decryptSisCredentials(value: string | null): Record<string, string> {
  if (!value) return {};
  const parts = value.split(":");
  if (parts.length !== 3) throw new Error("Invalid SIS credential envelope");
  const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(parts[0], "base64url"));
  decipher.setAuthTag(Buffer.from(parts[2], "base64url"));
  const plaintext = Buffer.concat([decipher.update(Buffer.from(parts[1], "base64url")), decipher.final()]).toString("utf8");
  const parsed: unknown = JSON.parse(plaintext);
  if (!parsed || typeof parsed !== "object") throw new Error("Invalid SIS credentials");
  return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}
