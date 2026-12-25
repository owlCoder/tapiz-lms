import { z } from "zod";

/**
 * The `.tapizdoc` / `.tapizdeck` interchange format.
 *
 * A Tapiz archive is a ZIP holding one document or deck plus every image it uses, so a file exported
 * from one account opens correctly on another - or on a different Tapiz installation entirely.
 *
 *   archive.tapizdoc (ZIP)
 *   ├── manifest.json      format/version/kind + provenance
 *   ├── payload.json       title, content, and per-kind config
 *   └── media/<fileId>     raw image bytes, named by their ORIGINAL storage id
 *
 * ZIP rather than a single JSON file because both content models reference images only by storage
 * `fileId` (see `DocumentContent`/`DeckContent`). A JSON-only export would carry dangling ids: the
 * importing account has no access to the exporter's storage scope, so every image would render
 * broken. Bundling the bytes is what makes the file self-contained.
 *
 * The `media/` entries keep their original ids purely as a join key: on import each file is
 * re-uploaded into the importer's own scope, receives a NEW id, and the payload's references are
 * rewritten through that old->new map. Original ids are never trusted or reused as storage ids.
 */

/** Bumped only for breaking layout changes; readers reject what they do not understand. */
export const TAPIZ_ARCHIVE_VERSION = 1;

export const TAPIZ_ARCHIVE_KINDS = ["document", "deck"] as const;
export type TapizArchiveKind = (typeof TAPIZ_ARCHIVE_KINDS)[number];

/** Magic string identifying the file, independent of its extension. */
export const TAPIZ_ARCHIVE_FORMAT = "tapiz.archive";

export const MANIFEST_ENTRY = "manifest.json";
export const PAYLOAD_ENTRY = "payload.json";
export const MEDIA_PREFIX = "media/";

export const FILE_EXTENSION_BY_KIND: Record<TapizArchiveKind, string> = {
  document: ".tapizdoc",
  deck: ".tapizdeck",
};

export const ARCHIVE_MIME_TYPE = "application/zip";

/*
 * Import limits. An archive is attacker-controlled input: it arrives as a ZIP whose declared
 * contents are only known after inflation, so both the number of media entries and their inflated
 * size are capped to keep a small upload from expanding into a huge allocation (a "zip bomb").
 */
export const MAX_ARCHIVE_BYTES = 40 * 1024 * 1024;
export const MAX_MEDIA_FILES = 200;
export const MAX_MEDIA_BYTES = 15 * 1024 * 1024;

/** Only formats the editors can actually render; anything else is dropped rather than re-uploaded. */
/**
 * Cap on a single bulk export (proposal #181).
 *
 * Each item costs a permission check plus its image fetches, and the whole ZIP is built in memory
 * inside one serverless invocation. 50 keeps the worst case well inside the time and memory budget
 * while covering any realistic "select all in this subject".
 */
export const MAX_BULK_EXPORT_ITEMS = 50;

export const ALLOWED_MEDIA_MIME = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;

export const manifestSchema = z.object({
  format: z.literal(TAPIZ_ARCHIVE_FORMAT),
  version: z.number().int().positive(),
  kind: z.enum(TAPIZ_ARCHIVE_KINDS),
  /** Informational provenance only - never used for authorization. */
  exportedAt: z.string().optional(),
  appVersion: z.string().optional(),
});

export type TapizArchiveManifest = z.infer<typeof manifestSchema>;

/*
 * `content` and `config` stay `unknown` here on purpose: this schema validates the ENVELOPE, and the
 * per-kind body is validated by the domain's own sanitizer/schema after the kind is known
 * (`sanitizeTiptapDoc` for documents, the deck content schema for decks). Parsing it twice, in two
 * places, is how the two would drift.
 */
export const payloadSchema = z.object({
  title: z.string().min(1).max(300),
  content: z.unknown(),
  headerConfig: z.unknown().optional(),
  footerConfig: z.unknown().optional(),
  pageConfig: z.unknown().optional(),
  deckConfig: z.unknown().optional(),
});

export type TapizArchivePayload = z.infer<typeof payloadSchema>;

/** Strips path separators so a crafted entry name cannot escape the media directory on extract. */
export function mediaEntryName(fileId: string): string {
  return `${MEDIA_PREFIX}${fileId.replace(/[^a-zA-Z0-9._-]/g, "")}`;
}

/** Inverse of `mediaEntryName`; returns null for anything outside `media/`. */
export function fileIdFromEntry(entryName: string): string | null {
  if (!entryName.startsWith(MEDIA_PREFIX)) return null;
  const id = entryName.slice(MEDIA_PREFIX.length);
  if (!id || id.includes("/") || id.includes("\\") || id.includes("..")) return null;
  return id;
}

/**
 * Filename offered to the user. The title drives it, so an exported file is recognisable on disk,
 * but it is sanitized: a title is free text and can contain path separators, control characters, or
 * be empty entirely.
 */
export function archiveFileName(title: string, kind: TapizArchiveKind): string {
  const base = [...title]
    // Control characters are filtered by codepoint rather than by a regex class of raw control
    // bytes, which is unreadable in source and easily corrupted by tooling.
    .filter((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return code > 0x1f && code !== 0x7f;
    })
    .join("")
    // Then the characters Windows/POSIX reject inside a filename.
    .replace(/[/\\?%*:|"<>]/g, "-")
    .trim()
    .slice(0, 80)
    // A trailing dot or space is an invalid filename on Windows.
    .replace(/[. ]+$/, "");
  return `${base || "tapiz"}${FILE_EXTENSION_BY_KIND[kind]}`;
}
