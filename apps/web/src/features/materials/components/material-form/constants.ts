export const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "text/plain",
]);

export const ALLOWED_ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.zip,.txt";

export const MATERIAL_INPUT_CLASSNAME =
  "w-full border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-3 py-2 text-sm text-[var(--color-txt-1)] outline-none transition-colors duration-150 focus:border-[var(--color-primary-300)]";

export const MATERIAL_LABEL_CLASSNAME =
  "text-xs font-semibold uppercase tracking-wide text-[var(--color-txt-3)]";

