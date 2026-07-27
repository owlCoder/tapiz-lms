export const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "text/plain",
]);

export const MAX_TASK_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

/**
 * Inline images embedded in Tapiz Docs and Tapiz Decks content.
 *
 * Deliberately much smaller than `MAX_ATTACHMENT_SIZE`: an attachment is downloaded on demand,
 * whereas these images are fetched every time a document is opened or a deck is presented, and a
 * deck can hold dozens of them. 5 MB is well above what a screenshot or diagram needs while
 * keeping a full deck's media budget sane.
 *
 * Only raster formats a browser renders natively AND the PDF exporter can embed. Notably absent:
 * `image/svg+xml` (an SVG is a script-execution vector, so it never becomes an inline image) and
 * `image/gif` (jsPDF cannot embed it, so it would render on screen but vanish in the PDF).
 */
export const MAX_INLINE_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_INLINE_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
