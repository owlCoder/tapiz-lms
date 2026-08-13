import type { ZodTypeAny, z } from "zod";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { getCookie } from "hono/cookie";
import type { StructuredError } from "../../shared/result";
import { DevHintByMessageCode } from "../../shared/errorCode";
import { MAX_INLINE_IMAGE_SIZE } from "../../shared/fileUpload";

/**
 * Builds the `cause` for a validation HTTPException. `errorHandler.ts` special-cases a
 * `StructuredError` cause (`isStructuredError`) and emits `{ code, params, message }` instead of
 * raw prose — this is what lets `useApiError` show a translated `errors.VALIDATION_ERROR` message
 * instead of the literal Zod issue text (e.g. "Too small: expected string to have >=4 characters").
 * `params.field` is the first failing issue's dot-path (e.g. "academicYear"), for interpolation.
 */
function validationErrorCause(error: z.ZodError): StructuredError {
  const issue = error.issues[0];
  return {
    code: "VALIDATION_ERROR",
    params: issue ? { field: issue.path.join(".") || "root" } : undefined,
    message: DevHintByMessageCode.VALIDATION_ERROR + (issue ? `: ${issue.message} (${issue.path.join(".")})` : ""),
  };
}

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "text/plain",
  "text/csv",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  "video/mp4",
  "video/webm",
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
]);

/** Rejects the request with 415 if the file MIME type is not in the allowed list. */
export function checkUploadMime(file: File): void {
  const mime = file.type || "application/octet-stream";
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    throw new HTTPException(415, { message: `Tip fajla nije dozvoljen: ${mime}` });
  }
}

/** Rejects the request with 413 if the file exceeds MAX_UPLOAD_BYTES.
 *  Must be called before arrayBuffer() to avoid buffering oversized data. */
export function checkUploadSize(c: Context, file: File): void {
  const contentLength = Number(c.req.header("content-length") ?? NaN);
  if (!isNaN(contentLength) && contentLength > MAX_UPLOAD_BYTES) {
    throw new HTTPException(413, { message: "Fajl je prevelik (max 50 MB)" });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new HTTPException(413, { message: "Fajl je prevelik (max 50 MB)" });
  }
}

/**
 * Rejects the request with 413 if an inline image exceeds `MAX_INLINE_IMAGE_SIZE` (5 MB).
 *
 * Separate from `checkUploadSize` because inline images have their own, much lower ceiling than
 * file attachments. Checks `content-length` first so an oversized body is refused before
 * `arrayBuffer()` buffers it into memory — the whole reason this runs in the route, not the service.
 */
export function checkInlineImageSize(c: Context, file: File): void {
  const contentLength = Number(c.req.header("content-length") ?? NaN);
  if (!isNaN(contentLength) && contentLength > MAX_INLINE_IMAGE_SIZE) {
    throw new HTTPException(413, { message: "Slika je prevelika (max 5 MB)" });
  }
  if (file.size > MAX_INLINE_IMAGE_SIZE) {
    throw new HTTPException(413, { message: "Slika je prevelika (max 5 MB)" });
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** True for a canonical v1–v5 UUID. Used to validate storage file ids taken from a path param. */
export function isUuid(value: string | undefined): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/** Parse and validate a request body against a Zod schema.
 *  Throws HTTPException(400) on invalid payload. */
export async function parseBody<T extends ZodTypeAny>(
  c: Context,
  schema: T,
): Promise<z.infer<T>> {
  const body = await c.req.json().catch(() => ({}));
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HTTPException(400, { message: result.error.issues[0]?.message ?? "Neispravan zahtev", cause: validationErrorCause(result.error) });
  }
  return result.data;
}

/** Parse and validate path params against a Zod schema.
 *  Throws HTTPException(400) on invalid params. */
export function parseParams<T extends ZodTypeAny>(
  c: Context,
  schema: T,
): z.infer<T> {
  const result = schema.safeParse(c.req.param());
  if (!result.success) {
    throw new HTTPException(400, { message: result.error.issues[0]?.message ?? "Neispravni parametri", cause: validationErrorCause(result.error) });
  }
  return result.data;
}

/** Parse and validate query params against a Zod schema.
 *  Throws HTTPException(400) on invalid query. */
export function parseQuery<T extends ZodTypeAny>(
  c: Context,
  schema: T,
): z.infer<T> {
  const result = schema.safeParse(c.req.query());
  if (!result.success) {
    throw new HTTPException(400, { message: result.error.issues[0]?.message ?? "Neispravan query", cause: validationErrorCause(result.error) });
  }
  return result.data;
}

/** Parse and validate a multipart/form-data or x-www-form-urlencoded body against a Zod schema.
 *  Throws HTTPException(400) on invalid payload. */
export async function parseFormBody<T extends ZodTypeAny>(
  c: Context,
  schema: T,
): Promise<z.infer<T>> {
  const form = await c.req.parseBody().catch(() => ({}));
  const result = schema.safeParse(form);
  if (!result.success) {
    throw new HTTPException(400, { message: result.error.issues[0]?.message ?? "Neispravan zahtev", cause: validationErrorCause(result.error) });
  }
  return result.data;
}

/** Parse and validate request headers against a Zod schema.
 *  Throws HTTPException(400) on invalid headers. */
export function parseHeaders<T extends ZodTypeAny>(
  c: Context,
  schema: T,
): z.infer<T> {
  const raw: Record<string, string> = {};
  for (const key of Object.keys((schema as unknown as { shape?: Record<string, unknown> }).shape ?? {})) {
    const value = c.req.header(key);
    if (value !== undefined) raw[key] = value;
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new HTTPException(400, { message: result.error.issues[0]?.message ?? "Neispravni header-i", cause: validationErrorCause(result.error) });
  }
  return result.data;
}

/** Parse and validate request cookies against a Zod schema.
 *  Throws HTTPException(400) on invalid cookies. */
export function parseCookies<T extends ZodTypeAny>(
  c: Context,
  schema: T,
): z.infer<T> {
  const raw: Record<string, string> = {};
  for (const key of Object.keys((schema as unknown as { shape?: Record<string, unknown> }).shape ?? {})) {
    const value = getCookie(c, key);
    if (value !== undefined) raw[key] = value;
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new HTTPException(400, { message: result.error.issues[0]?.message ?? "Neispravni kolačići", cause: validationErrorCause(result.error) });
  }
  return result.data;
}
