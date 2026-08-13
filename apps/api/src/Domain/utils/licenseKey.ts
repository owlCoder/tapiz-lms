import { randomInt } from "node:crypto";

const KEY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function checksum(body: string): string {
  let sum = 0;
  for (const ch of body.replaceAll("-", "")) sum = (sum * 31 + ch.charCodeAt(0)) % 9973;
  let out = "";
  for (let i = 0; i < 4; i++) {
    out = KEY_ALPHABET[sum % KEY_ALPHABET.length] + out;
    sum = Math.floor(sum / KEY_ALPHABET.length);
  }
  return out.padStart(4, KEY_ALPHABET[0]);
}

export function normalizeLicenseKey(key: string): string {
  return key.trim().toUpperCase();
}

export function isValidLicenseKeyFormat(key: string): boolean {
  const normalized = normalizeLicenseKey(key);
  if (!/^TPZ-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(normalized)) return false;
  const parts = normalized.split("-");
  return checksum(parts.slice(0, 5).join("-")) === parts[5];
}

export function makeLicenseKey(): string {
  const chunk = () => Array.from({ length: 4 }, () => KEY_ALPHABET[randomInt(KEY_ALPHABET.length)]).join("");
  const body = `TPZ-${chunk()}-${chunk()}-${chunk()}-${chunk()}`;
  return `${body}-${checksum(body)}`;
}
