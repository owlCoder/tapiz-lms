import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { lookup } from "node:dns/promises";
import { MessageCode } from "../../../shared/errorCode";

const MAX_BODY_BYTES = 64 * 1024;

function encryptionKey(): Buffer {
  const raw = process.env.INTEGRATION_SECRET_KEY;
  if (!raw) throw new Error(MessageCode.WEBHOOK_SECRET_NOT_CONFIGURED);
  return createHash("sha256").update(raw).digest();
}

export function encryptWebhookSecret(secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
}

export function decryptWebhookSecret(value: string): string {
  const [version, iv, tag, ciphertext] = value.split(".");
  if (version !== "v1" || !iv || !tag || !ciphertext) throw new Error("invalid webhook secret ciphertext");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
}

export function generateWebhookSecret(): string { return `whsec_${randomBytes(32).toString("hex")}`; }

export async function validateWebhookTarget(raw: string): Promise<URL> {
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error(MessageCode.WEBHOOK_TARGET_INVALID); }
  if (url.protocol !== "https:" || url.username || url.password || url.port === "80") throw new Error(MessageCode.WEBHOOK_TARGET_INVALID);
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!hostname || hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname === "metadata.google.internal") throw new Error(MessageCode.WEBHOOK_TARGET_SSRF_BLOCKED);
  const addresses = isIP(hostname) ? [hostname] : (await lookup(hostname, { all: true, verbatim: true })).map((entry) => entry.address);
  if (!addresses.length || addresses.some(isPrivateAddress)) throw new Error(MessageCode.WEBHOOK_TARGET_SSRF_BLOCKED);
  return url;
}

function isPrivateAddress(address: string): boolean {
  const normalized = address.toLowerCase();
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.slice(7);
    if (mapped.includes(".")) return isPrivateAddress(mapped);
    const hextets = mapped.split(":");
    if (hextets.length === 2) {
      const high = Number.parseInt(hextets[0], 16); const low = Number.parseInt(hextets[1], 16);
      if (Number.isFinite(high) && Number.isFinite(low)) return isPrivateAddress(`${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`);
    }
  }
  if (normalized === "::" || normalized === "::1" || normalized === "0:0:0:0:0:0:0:1" || normalized === "0.0.0.0") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd") || normalized.startsWith("fe8") || normalized.startsWith("fe9") || normalized.startsWith("fea") || normalized.startsWith("feb")) return true;
  const parts = normalized.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return parts[0] === 10 || parts[0] === 127 || parts[0] === 169 && parts[1] === 254 || parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31 || parts[0] === 192 && parts[1] === 168 || parts[0] >= 224;
}

export function buildWebhookSignature(secret: string, timestamp: number, body: string): string {
  return `v1=${createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")}`;
}

export function safeWebhookBody(payload: Record<string, unknown>): string {
  const body = JSON.stringify(payload);
  if (Buffer.byteLength(body, "utf8") > MAX_BODY_BYTES) throw new Error(MessageCode.WEBHOOK_PAYLOAD_TOO_LARGE);
  return body;
}

export function signaturesEqual(expected: string, actual: string): boolean {
  const a = Buffer.from(expected); const b = Buffer.from(actual);
  return a.length === b.length && timingSafeEqual(a, b);
}
