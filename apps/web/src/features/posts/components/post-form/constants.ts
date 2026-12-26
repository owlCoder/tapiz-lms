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

export const POST_INPUT_CLASSNAME =
  "w-full rounded-lg border border-border-hi bg-ink-200 px-3 py-2 text-sm text-txt-1 outline-none transition-colors duration-150 focus:border-txt-1";

export const POST_LABEL_CLASSNAME =
  "text-xs font-semibold text-txt-2";

