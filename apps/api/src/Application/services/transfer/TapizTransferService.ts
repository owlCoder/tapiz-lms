import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { Result, Ok, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { InlineImageService } from "../media/InlineImageService";
import { sniffImageMime, type SniffedImage } from "../media/imageSniff";
import {
  TAPIZ_ARCHIVE_FORMAT,
  TAPIZ_ARCHIVE_VERSION,
  MANIFEST_ENTRY,
  PAYLOAD_ENTRY,
  MAX_ARCHIVE_BYTES,
  MAX_MEDIA_FILES,
  MAX_MEDIA_BYTES,
  manifestSchema,
  payloadSchema,
  mediaEntryName,
  fileIdFromEntry,
  type TapizArchiveKind,
  type TapizArchivePayload,
} from "./tapizArchive";

/** Result of reading an archive: content with every media id already rewritten to the new upload. */
export interface ParsedArchive {
  kind: TapizArchiveKind;
  payload: TapizArchivePayload;
}

const STORAGE_IS_FULL: readonly MessageCode[] = [MessageCode.STORAGE_LIMIT_REACHED, MessageCode.STORAGE_QUOTA_EXCEEDED];

/**
 * Reads and writes `.tapizdoc` / `.tapizdeck` archives.
 *
 * Deliberately domain-agnostic, mirroring `InlineImageService`: the caller has already authorized
 * the operation and resolved the `subjectId`, and hands in the content plus the ids of the images it
 * references. This service only knows how to move that pair in and out of a ZIP, so Docs and Decks
 * share one implementation rather than growing two subtly different archive readers.
 */
export class TapizTransferService {
  constructor(
    private readonly images: InlineImageService,
    private readonly logger: ILogger,
  ) {}

  /** An archive that silently lost its pictures would look complete, so it is not built at all. */
  blockedByStorage(imageFileIds: string[]): boolean {
    return imageFileIds.length > 0 && this.images.disabled;
  }

  /**
   * Packs content plus its images into an archive.
   *
   * Images that can no longer be fetched are skipped rather than failing the export: losing one
   * picture is a far better outcome than a user being unable to get their document out at all. Their
   * ids stay in the payload and simply resolve to nothing on import.
   */
  async export(params: {
    kind: TapizArchiveKind;
    subjectId: number;
    payload: TapizArchivePayload;
    imageFileIds: string[];
    appVersion?: string;
  }): Promise<Buffer> {
    const files: Record<string, Uint8Array> = {
      [MANIFEST_ENTRY]: strToU8(JSON.stringify({
        format: TAPIZ_ARCHIVE_FORMAT,
        version: TAPIZ_ARCHIVE_VERSION,
        kind: params.kind,
        exportedAt: new Date().toISOString(),
        ...(params.appVersion ? { appVersion: params.appVersion } : {}),
      }, null, 2)),
      [PAYLOAD_ENTRY]: strToU8(JSON.stringify(params.payload, null, 2)),
    };

    // De-duplicated: the same picture used on ten slides is stored once.
    const uniqueIds = [...new Set(params.imageFileIds)].slice(0, MAX_MEDIA_FILES);
    for (const fileId of uniqueIds) {
      const fetched = await this.images.fetchBytes(params.subjectId, fileId);
      if (!fetched) continue;
      files[mediaEntryName(fileId)] = new Uint8Array(fetched.buffer);
    }

    return Buffer.from(zipSync(files, { level: 6 }));
  }

  /**
   * Packs several already-built archives into one ZIP for download.
   *
   * A ZIP of archives rather than a new multi-item format: each entry stays a valid `.tapizdoc` /
   * `.tapizdeck` that the existing importer reads unchanged, so bulk export needs no bulk import to
   * be useful. Unzipping gives back exactly the files a one-by-one export would have produced.
   *
   * Names collide often in practice (two subjects each with "Uvod"), so duplicates get a numeric
   * suffix instead of silently overwriting each other inside the ZIP.
   */
  bundle(entries: { fileName: string; archive: Buffer }[]): Buffer {
    const files: Record<string, Uint8Array> = {};
    const used = new Set<string>();

    for (const entry of entries) {
      let name = entry.fileName;
      if (used.has(name)) {
        const dot = name.lastIndexOf(".");
        const stem = dot > 0 ? name.slice(0, dot) : name;
        const ext = dot > 0 ? name.slice(dot) : "";
        let suffix = 2;
        while (used.has(`${stem} (${suffix})${ext}`)) suffix++;
        name = `${stem} (${suffix})${ext}`;
      }
      used.add(name);
      files[name] = new Uint8Array(entry.archive);
    }

    /*
     * `level: 0` (store): every entry is already a compressed ZIP, so re-deflating spends CPU to
     * save almost nothing. This matters on a serverless invocation with a hard time budget.
     */
    return Buffer.from(zipSync(files, { level: 0 }));
  }

  /**
   * Reads an archive, re-uploads its images into the importer's own storage scope, and returns the
   * payload with every image reference rewritten to the new ids.
   *
   * The original ids are only ever a join key between `payload.json` and `media/`. They are never
   * reused as storage ids, because the importing user generally has no access to the exporting
   * account's storage scope - reusing them would produce a document full of images it cannot read.
   */
  async import(params: {
    archive: Buffer;
    expectedKind: TapizArchiveKind;
    subjectId: number;
    actorId: number;
    folderPath: string;
  }): Promise<Result<ParsedArchive>> {
    if (params.archive.byteLength > MAX_ARCHIVE_BYTES) {
      return ErrCode(MessageCode.FILE_TOO_LARGE, { maxMb: Math.round(MAX_ARCHIVE_BYTES / (1024 * 1024)) });
    }

    let entries: Record<string, Uint8Array>;
    try {
      entries = unzipSync(new Uint8Array(params.archive));
    } catch {
      return ErrCode(MessageCode.INVALID_FILE_TYPE);
    }

    const manifestRaw = entries[MANIFEST_ENTRY];
    const payloadRaw = entries[PAYLOAD_ENTRY];
    if (!manifestRaw || !payloadRaw) return ErrCode(MessageCode.INVALID_FILE_TYPE);

    const manifest = manifestSchema.safeParse(safeJson(strFromU8(manifestRaw)));
    if (!manifest.success) return ErrCode(MessageCode.INVALID_FILE_TYPE);

    // A newer archive may use structures this build cannot represent, so refuse rather than
    // silently importing a partial document.
    if (manifest.data.version > TAPIZ_ARCHIVE_VERSION) return ErrCode(MessageCode.INVALID_FILE_TYPE);
    if (manifest.data.kind !== params.expectedKind) return ErrCode(MessageCode.INVALID_FILE_TYPE);

    const payload = payloadSchema.safeParse(safeJson(strFromU8(payloadRaw)));
    if (!payload.success) return ErrCode(MessageCode.INVALID_FILE_TYPE);

    /*
     * Re-upload each bundled image and build the old->new id map. `InlineImageService.upload` still
     * sniffs the real MIME from the bytes, so a crafted archive cannot smuggle a non-image through
     * by naming its entry `media/<uuid>`.
     *
     * The re-upload filename needs a real extension, not the bare `media/<uuid>` entry name: the
     * file storage's file-type rule (`isAllowedFile`) checks the bytes against the FILENAME's
     * extension — an extension-less filename was silently refused on every archive import,
     * dropping every image without surfacing an
     * error to the user (the "skipped media entry" path below is designed to tolerate a genuinely
     * corrupt/oversized entry, so it swallowed this too). Sniffing here, before the upload call, is
     * what lets the filename carry the extension the gate needs.
     */
    if (this.images.disabled && Object.keys(entries).some((name) => fileIdFromEntry(name))) {
      return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);
    }

    const idMap = new Map<string, string>();
    let mediaCount = 0;
    for (const [entryName, bytes] of Object.entries(entries)) {
      const originalId = fileIdFromEntry(entryName);
      if (!originalId) continue;
      if (++mediaCount > MAX_MEDIA_FILES) break;
      if (bytes.byteLength > MAX_MEDIA_BYTES) continue;

      const buffer = Buffer.from(bytes);
      const sniffed = sniffImageMime(buffer);
      if (!sniffed) {
        this.logger.warn("[TapizTransferService.import] skipped media entry (not a recognized image)", { entryName });
        continue;
      }

      const uploaded = await this.images.upload({
        subjectId: params.subjectId,
        actorId: params.actorId,
        folderPath: params.folderPath,
        fileName: `${originalId}.${extensionForMime(sniffed.mimeType)}`,
        mimeType: sniffed.mimeType,
        buffer,
      });
      // A rejected image (too large, storage error) must not abort the whole import; the
      // reference is simply left unmapped and drops out below. A full bucket or quota does abort:
      // every following image would be lost the same way.
      if (uploaded.ok) idMap.set(originalId, uploaded.value.fileId);
      else if (STORAGE_IS_FULL.includes(uploaded.error.code)) return ErrCode(uploaded.error.code);
      else this.logger.warn("[TapizTransferService.import] skipped media entry", { entryName });
    }

    return Ok({
      kind: manifest.data.kind,
      payload: { ...payload.data, content: remapImageIds(payload.data.content, idMap) },
    });
  }
}

function safeJson(text: string): unknown {
  try { return JSON.parse(text); } catch { return null; }
}

/** Matches `sniffImageMime`'s `SniffedImage["mimeType"]` union — the only MIME types it ever returns. */
function extensionForMime(mimeType: SniffedImage["mimeType"]): string {
  switch (mimeType) {
    case "image/png": return "png";
    case "image/jpeg": return "jpg";
    case "image/webp": return "webp";
  }
}

/**
 * Rewrites every `fileId` in a content tree through the old->new map, in place of the exporter's ids.
 *
 * Structure-agnostic on purpose: it walks any object/array and rewrites any `fileId` string it
 * finds. That covers a Tiptap `image` node, a deck `ImageElement`, and a slide's `background`
 * without this service having to know any of those shapes - which is what lets one implementation
 * serve both domains, and keeps it correct when either content model gains a new image-bearing node.
 *
 * An id with no mapping (its bytes were missing or rejected) is dropped, so the node renders as a
 * broken-image placeholder rather than pointing at a file id belonging to another account.
 */
function remapImageIds(node: unknown, idMap: Map<string, string>): unknown {
  if (Array.isArray(node)) return node.map((child) => remapImageIds(child, idMap));
  if (!node || typeof node !== "object") return node;

  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    if (key === "fileId" && typeof value === "string") {
      const mapped = idMap.get(value);
      if (mapped) out[key] = mapped;
      continue;
    }
    out[key] = remapImageIds(value, idMap);
  }
  return out;
}

/** Collects every `fileId` in a content tree, for the export side. Mirrors `remapImageIds`. */
export function collectFileIds(node: unknown, acc: string[] = []): string[] {
  if (Array.isArray(node)) {
    node.forEach((child) => collectFileIds(child, acc));
    return acc;
  }
  if (!node || typeof node !== "object") return acc;

  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    if (key === "fileId" && typeof value === "string") acc.push(value);
    else collectFileIds(value, acc);
  }
  return acc;
}
