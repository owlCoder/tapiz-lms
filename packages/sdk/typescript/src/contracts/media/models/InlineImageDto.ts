/**
 * Result of uploading an image embedded inline in a Tapiz Doc or a Tapiz Deck.
 *
 * Content persists only `fileId`. `url` is a short-lived signed URL for rendering right away —
 * it must NOT be stored alongside the id, because it expires; re-resolve it on open instead.
 */
export interface InlineImageDto {
  fileId: string;
  url: string;
  /** Intrinsic pixel size, so the editor can insert at the true aspect ratio. Null if unreadable. */
  width: number | null;
  height: number | null;
}

/** Freshly signed URL for an image already referenced by content. */
export interface InlineImageUrlDto {
  url: string;
}

/** Reusable image shown in the subject-scoped Docs/Decks content library. */
export interface InlineImageLibraryItemDto {
  fileId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}
