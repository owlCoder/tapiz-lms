import type { StorageBucketLimits, StorageUsageState } from "../../../Domain/dto/storage/storageDtos";

/**
 * Cloudflare R2's free plan: 10 GB stored, 1M class A and 10M class B operations a month. Also the
 * most an admin can set: limits can be lowered, never raised or removed.
 */
export const DEFAULT_STORAGE_LIMITS = {
  storageBytesLimit: 10 * 1024 * 1024 * 1024,
  classAOpsLimit: 1_000_000,
  classBOpsLimit: 10_000_000,
  softThresholdPct: 90,
} satisfies StorageBucketLimits;

/** The saved limits, held within the free plan whatever the row says. */
export function effectiveLimits(saved: StorageBucketLimits | null): StorageBucketLimits {
  const capped = (key: keyof StorageBucketLimits) =>
    Math.min(saved?.[key] ?? DEFAULT_STORAGE_LIMITS[key], DEFAULT_STORAGE_LIMITS[key]);
  return {
    storageBytesLimit: capped("storageBytesLimit"),
    classAOpsLimit: capped("classAOpsLimit"),
    classBOpsLimit: capped("classBOpsLimit"),
    softThresholdPct: capped("softThresholdPct"),
  };
}

/** The file-type rule in force until an admin saves a global one. */
export const DEFAULT_FILE_TYPES = {
  allowedExt: ["pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "txt", "png", "jpg", "jpeg", "gif", "webp", "json", "zip"],
  allowedMime: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain",
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
    "application/json",
    "application/zip",
    "application/x-zip-compressed",
  ],
};

/** `lms/faculty:1/subject:2` → itself, `lms/faculty:1`, `lms`. */
export function scopeChain(scope: string): string[] {
  const parts = scope.split("/").filter(Boolean);
  return parts.map((_, index) => parts.slice(0, parts.length - index).join("/"));
}

/** A caller scoped to `expected` reaches files in that scope and below it. */
export function isInScope(expected: string, actual: string): boolean {
  return expected === actual || actual.startsWith(`${expected}/`);
}

export function usageState(usedBytes: number, limitBytes: number | null, softThresholdPct: number): StorageUsageState {
  if (limitBytes === null) return "ok";
  if (usedBytes >= limitBytes) return "exceeded";
  return usedBytes >= limitBytes * (softThresholdPct / 100) ? "warning" : "ok";
}

export function percentOf(used: number, limit: number | null): number | null {
  return limit ? Math.round((used / limit) * 1000) / 10 : null;
}

/** `YYYY-MM` in UTC: operation counters start over each month. */
export function currentPeriod(now = new Date()): string {
  return now.toISOString().slice(0, 7);
}

/** Header value for a download; names outside ASCII go in the RFC 5987 `filename*` form. */
export function attachmentDisposition(fileName: string): string {
  const name = fileName.replace(/["\r\n]/g, "");
  if (/^[\x20-\x7e]*$/.test(name)) return `attachment; filename="${name}"`;
  return `attachment; filename="${name.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot === -1 ? "" : fileName.slice(dot + 1).toLowerCase();
}

const SIGNATURES: { family: string; matches: (bytes: Buffer) => boolean }[] = [
  { family: "pdf", matches: (b) => b.subarray(0, 4).toString("latin1") === "%PDF" },
  { family: "png", matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { family: "jpg", matches: (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) },
  { family: "gif", matches: (b) => ["GIF87a", "GIF89a"].includes(b.subarray(0, 6).toString("latin1")) },
  { family: "webp", matches: (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP" },
  // Plain zip and every OOXML format (docx, xlsx, pptx).
  { family: "zip", matches: (b) => b.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) },
];

/** What the first bytes say the file is, or `null` when they say nothing. */
function sniff(bytes: Buffer): string | null {
  const signature = SIGNATURES.find((candidate) => candidate.matches(bytes));
  if (signature) return signature.family;
  const sample = bytes.subarray(0, 512);
  if (sample.length === 0) return null;
  const printable = sample.filter((b) => b === 9 || b === 10 || b === 13 || (b >= 32 && b <= 126) || b >= 128).length;
  return printable / sample.length > 0.95 ? "text" : null;
}

/**
 * The declared extension or MIME type has to be allowed, and the bytes have to belong to the same
 * family as the extension: a renamed executable is refused whatever it calls itself. Legacy binary
 * Office files (doc, ppt, xls) have no signature here and are refused.
 */
export function isAllowedFile(
  policy: { allowedExt: string[]; allowedMime: string[] },
  fileName: string,
  mimeType: string,
  bytes: Buffer,
): boolean {
  const extension = extensionOf(fileName);
  if (!policy.allowedExt.includes(extension) && !policy.allowedMime.includes(mimeType)) return false;
  const found = sniff(bytes);
  if (found === null) return false;
  if (found === extension) return true;
  if (found === "zip") return ["docx", "xlsx", "pptx"].includes(extension);
  return found === "text" && ["txt", "json"].includes(extension);
}
