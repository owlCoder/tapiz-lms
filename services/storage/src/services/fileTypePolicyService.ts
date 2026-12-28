/**
 * File-type policy resolution + magic-bytes sniffing.
 *
 * Resolution: same longest-matching-scope-prefix-wins pattern as quotas
 * (section 3 explicitly says "ista [rezolucija] kao kod kvota"). `''` is the
 * global default row. We walk from the full scope up to the root
 * (segment-by-segment, splitting on '/'), returning the first defined row.
 *
 * Two checks per spec section 3:
 *  1. Cheap pre-check at upload init — declared extension/MIME against the
 *     resolved policy.
 *  2. Magic-bytes sniffing at complete — real content bytes, since the
 *     client-declared Content-Type is never trusted (renamed .exe → .pdf
 *     must be caught here).
 *
 * Magic-byte signatures are hand-rolled (not the `file-type` npm package) —
 * the set we need to support is small and fixed (spec section 3 examples),
 * and avoiding the extra dependency keeps this service's footprint small
 * per the "utility service" house rules. Documented limitation: zip-based
 * OOXML (docx/xlsx/pptx) share the same `PK\x03\x04` zip signature, so we
 * cannot distinguish e.g. .docx from a plain .zip from bytes alone — we
 * accept the declared extension/MIME for the OOXML subtype once the zip
 * signature is confirmed, which is good enough for the "wrong file family"
 * threat model (this is not meant to be a rename-proof OOXML parser).
 */
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { fileTypePolicies } from "../db/schema";
import { getOrSetJson } from "../cache/cache";

export interface FileTypePolicy {
  scopePrefix: string;
  allowedExt: string[];
  allowedMime: string[];
}

const CACHE_TTL_SEC = 300;

function ancestorScopes(scope: string): string[] {
  const segments = scope.split("/").filter(Boolean);
  const scopes: string[] = [];
  for (let i = segments.length; i >= 0; i--) {
    scopes.push(segments.slice(0, i).join("/"));
  }
  if (!scopes.includes("")) scopes.push("");
  return scopes;
}

async function loadPolicyRow(scopePrefix: string): Promise<FileTypePolicy | null> {
  return getOrSetJson(`filetype-policy:${scopePrefix}`, CACHE_TTL_SEC, async () => {
    const rows = await db
      .select()
      .from(fileTypePolicies)
      .where(eq(fileTypePolicies.scopePrefix, scopePrefix))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return { scopePrefix: row.scopePrefix, allowedExt: row.allowedExt, allowedMime: row.allowedMime };
  });
}

/** Resolves the effective policy for a scope: nearest ancestor with a defined row wins, '' is the fallback. */
export async function resolveFileTypePolicy(scope: string): Promise<FileTypePolicy> {
  for (const candidate of ancestorScopes(scope)) {
    const row = await loadPolicyRow(candidate);
    if (row) return row;
  }
  // No global row seeded yet — fail closed with an empty allowlist rather than allow everything.
  return { scopePrefix: "", allowedExt: [], allowedMime: [] };
}

export function extensionOf(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  if (idx === -1 || idx === fileName.length - 1) return "";
  return fileName.slice(idx + 1).toLowerCase();
}

export interface PolicyCheckResult {
  allowed: boolean;
  decidedBy: string; // 'global' or the scope prefix that decided
}

export async function checkDeclaredType(
  scope: string,
  fileName: string,
  mimeType: string,
): Promise<PolicyCheckResult> {
  const policy = await resolveFileTypePolicy(scope);
  const ext = extensionOf(fileName);
  const allowed = policy.allowedExt.includes(ext) || policy.allowedMime.includes(mimeType);
  return { allowed, decidedBy: policy.scopePrefix === "" ? "global" : policy.scopePrefix };
}

// ── Magic-bytes signatures ──────────────────────────────────────────────────

type Sniffer = (buf: Buffer) => boolean;

const SIGNATURES: { ext: string; sniff: Sniffer }[] = [
  { ext: "pdf", sniff: (b) => b.subarray(0, 4).toString("latin1") === "%PDF" },
  { ext: "png", sniff: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: "jpg", sniff: (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) },
  { ext: "gif", sniff: (b) => ["GIF87a", "GIF89a"].includes(b.subarray(0, 6).toString("latin1")) },
  { ext: "webp", sniff: (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP" },
  // Zip-based: plain zip AND all OOXML formats (docx/xlsx/pptx) share this signature —
  // see documented limitation above.
  { ext: "zip", sniff: (b) => b.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) },
];

const OOXML_EXTS = new Set(["docx", "xlsx", "pptx", "zip"]);
const TEXT_EXTS = new Set(["txt", "json"]);

/**
 * Best-effort magic-bytes family check. Returns the detected "family" ext
 * (e.g. 'zip' for any OOXML file, since we can't distinguish subtypes from
 * bytes alone) or 'text' for a plain-text heuristic, or null if unrecognized.
 */
export function sniffMagicBytes(buf: Buffer): string | null {
  for (const sig of SIGNATURES) {
    if (sig.sniff(buf)) return sig.ext;
  }
  // Best-effort plain-text heuristic: sample is mostly printable ASCII / UTF-8 continuation bytes.
  const sample = buf.subarray(0, Math.min(buf.length, 512));
  if (sample.length === 0) return null;
  let printable = 0;
  for (const byte of sample) {
    if (byte === 9 || byte === 10 || byte === 13 || (byte >= 32 && byte <= 126) || byte >= 128) {
      printable++;
    }
  }
  if (printable / sample.length > 0.95) return "text";
  return null;
}

/**
 * Verifies that the actual content bytes match the declared extension's
 * family. Declared `doc`/`ppt`/`xls` (legacy binary Office, OLE2 container)
 * are accepted without a dedicated signature check — out of scope for v1,
 * same "not a full parser" limitation as OOXML.
 */
export function contentMatchesDeclaredExt(declaredExt: string, buf: Buffer): boolean {
  const detected = sniffMagicBytes(buf);
  if (detected === null) return false;
  if (detected === declaredExt) return true;
  if (detected === "zip" && OOXML_EXTS.has(declaredExt)) return true;
  if (detected === "text" && TEXT_EXTS.has(declaredExt)) return true;
  return false;
}
