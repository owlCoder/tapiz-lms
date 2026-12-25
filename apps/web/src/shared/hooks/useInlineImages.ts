import { useCallback, useEffect, useRef, useState } from "react";

/** Accepted by the server (magic-number checked there); mirrored here for the file picker. */
export const INLINE_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
export const MAX_INLINE_IMAGE_BYTES = 5 * 1024 * 1024;

export interface InlineImageUploadResponse {
  fileId: string;
  url: string;
  width: number | null;
  height: number | null;
}

interface UseInlineImagesParams {
  /** Uploads the file and returns its storage id plus a signed URL. */
  upload: (file: File) => Promise<InlineImageUploadResponse>;
  /** Re-signs the URL for a file id already referenced by content. */
  resolveUrl: (fileId: string) => Promise<string>;
}

export interface UseInlineImagesResult {
  /** Synchronous lookup for the renderer; undefined until the URL has been resolved. */
  urlFor: (fileId: string) => string | undefined;
  /** Uploads a file, caches its URL, and resolves with the new file id. */
  uploadImage: (file: File) => Promise<InlineImageUploadResponse>;
  /** Queues resolution for ids found in existing content. Safe to call repeatedly. */
  ensureResolved: (fileIds: string[]) => void;
  /** True while one or more imported image URLs are being resolved. */
  isResolving: boolean;
  /** Client-side pre-check so an oversized/wrong-type file never starts an upload. */
  validate: (file: File) => string | null;
}

/**
 * Resolves storage file ids to signed URLs for inline images, with an in-memory cache.
 *
 * Needed because content stores only ids while `<img>` needs a URL, and signed URLs expire — so
 * they cannot be persisted next to the id. The cache is per editor session: one resolve per image
 * per open, not one per render.
 *
 * Returns a SYNCHRONOUS `urlFor` because Tiptap's `renderHTML` cannot await. Ids are resolved in
 * the background and a re-render is triggered when they land.
 */
export function useInlineImages({ upload, resolveUrl }: UseInlineImagesParams): UseInlineImagesResult {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [resolvingCount, setResolvingCount] = useState(0);
  // Tracks ids already requested so a re-render storm cannot fire duplicate requests. A ref, not
  // state, because touching it must never itself trigger a render.
  const pending = useRef<Set<string>>(new Set());
  const mounted = useRef(true);

  useEffect(() => {
    // React Strict Mode mounts, cleans up, and mounts effects once more in development. Resetting
    // the flag in the setup phase keeps the second (real) mount able to publish resolved URLs.
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const urlFor = useCallback((fileId: string) => urls[fileId], [urls]);

  const ensureResolved = useCallback((fileIds: string[]) => {
    for (const fileId of fileIds) {
      if (!fileId || pending.current.has(fileId)) continue;
      pending.current.add(fileId);
      if (mounted.current) setResolvingCount((count) => count + 1);
      void resolveUrl(fileId)
        .then((url) => {
          if (mounted.current) setUrls((prev) => ({ ...prev, [fileId]: url }));
        })
        .catch(() => {
          // Leave it unresolved: the node renders its placeholder rather than a broken image.
          // Dropped from `pending` so a later attempt (e.g. reopening the doc) can retry.
          pending.current.delete(fileId);
        })
        .finally(() => {
          if (mounted.current) setResolvingCount((count) => Math.max(0, count - 1));
        });
    }
  }, [resolveUrl]);

  const uploadImage = useCallback(async (file: File) => {
    const result = await upload(file);
    pending.current.add(result.fileId);
    if (mounted.current) setUrls((prev) => ({ ...prev, [result.fileId]: result.url }));
    return result;
  }, [upload]);

  const validate = useCallback((file: File): string | null => {
    if (!INLINE_IMAGE_ACCEPT.split(",").includes(file.type)) return "type";
    if (file.size > MAX_INLINE_IMAGE_BYTES) return "size";
    return null;
  }, []);

  return { urlFor, uploadImage, ensureResolved, isResolving: resolvingCount > 0, validate };
}
