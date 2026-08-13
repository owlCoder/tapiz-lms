import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { z } from "zod";

type HonoBodyData = string | ArrayBuffer | ReadableStream | Uint8Array<ArrayBuffer>;
import { getAppLogger } from "../../Infrastructure/logging/appLogger";
import type { ContractResponseDescriptor, RouteContract } from "./defineContract";
import { MessageCode } from "../../shared/errorCode";
import { structuredError } from "../../shared/result";

/**
 * Payload shape for `{ binary: true }` / `{ stream: true }` responses whose headers are only
 * known per-request (e.g. a filename or byte length computed from the downloaded file), not a
 * fixed value the contract can declare statically. Plain `BodyInit` still works unchanged for
 * responses where the contract's static `contentType` is the only header that varies.
 */
export interface BinaryResponsePayload {
  body: BodyInit;
  contentType?: string;
  contentDisposition?: string;
  contentLength?: string;
  cacheControl?: string;
  etag?: string;
}

const isDevOrTest = process.env.NODE_ENV !== "production";

/**
 * Domain DTOs carry `Date` for timestamp fields; the wire/schema shape is always the ISO string
 * `JSON.stringify` produces. Widen every `string`-typed field (and `string | null`) to also
 * accept `Date` so handlers can pass a DTO straight through `respond()` without each call site
 * doing `.toISOString()` by hand — `respond()` serializes them before validating/sending.
 */
type WithDates<T> = T extends string
  ? T | Date
  : T extends (infer U)[]
    ? WithDates<U>[]
    : T extends object
      ? { [K in keyof T]: WithDates<T[K]> }
      : T;

type PayloadOf<D extends ContractResponseDescriptor> = D extends { json: infer S }
  ? S extends z.ZodTypeAny
    ? WithDates<z.infer<S>>
    : never
  : D extends { headers: infer S }
    ? S extends z.ZodTypeAny
      ? z.infer<S>
      : never
    : D extends { empty: true }
      ? undefined
      : D extends { redirect: true }
        ? { location: string }
        : D extends { html: true }
          ? string
          : D extends { binary: true } | { stream: true }
            ? BodyInit | BinaryResponsePayload
            : never;

/**
 * Recursively converts `Date` instances to ISO strings so the payload matches the wire/schema
 * shape before validation. Copy-on-write: if no descendant actually contains a `Date`, returns
 * the exact same reference instead of allocating a full deep clone — most payloads have no
 * `Date` fields, so this avoids a full-tree copy on every response.
 */
export function serializeDates<T>(value: T): T {
  if (value instanceof Date) return value.toISOString() as unknown as T;

  if (Array.isArray(value)) {
    let changed = false;
    const mapped = value.map((item) => {
      const next = serializeDates(item);
      if (next !== item) changed = true;
      return next;
    });
    return (changed ? mapped : value) as unknown as T;
  }

  if (value && typeof value === "object") {
    let changed = false;
    const entries = Object.entries(value).map(([k, v]) => {
      const next = serializeDates(v);
      if (next !== v) changed = true;
      return [k, next] as const;
    });
    return (changed ? Object.fromEntries(entries) : value) as T;
  }

  return value;
}

/**
 * Sends a contract-described response and validates the payload against the response Zod
 * schema for `status`, so the contract is the real source of truth for the response shape,
 * not just documentation. In dev/test a mismatch throws (surfaced as a 500 by the global
 * error handler, loud enough to fail a test); in production it logs the mismatch and still
 * returns a 500 rather than shipping a payload that fails its own contract. Middleware/global
 * error responses do not go through here — they are covered by integration tests instead.
 */
export function respond<C extends RouteContract, Status extends keyof C["responses"] & number>(
  c: Context,
  contract: C,
  status: Status,
  payload: PayloadOf<C["responses"][Status]>,
): Response {
  const descriptor = contract.responses[status] as ContractResponseDescriptor;

  if ("empty" in descriptor && descriptor.empty) {
    // Respect headers the handler set via c.header() (e.g. ETag on a 304) —
    // a bare `new Response` would drop them.
    c.status(status as never);
    return c.body(null);
  }

  if ("redirect" in descriptor && descriptor.redirect) {
    const location = (payload as { location: string }).location;
    return c.redirect(location, status as 301 | 302 | 303 | 307 | 308);
  }

  if ("html" in descriptor && descriptor.html) {
    c.status(status as never);
    return c.html(payload as string);
  }

  if ("binary" in descriptor || "stream" in descriptor) {
    const isDescriptorPayload =
      payload !== null && typeof payload === "object" && "body" in (payload as object);
    const { body, contentType, contentDisposition, contentLength, cacheControl, etag } = isDescriptorPayload
      ? (payload as unknown as BinaryResponsePayload)
      : ({ body: payload as BodyInit } as BinaryResponsePayload);

    c.header(
      "Content-Type",
      contentType ??
        ("binary" in descriptor ? descriptor.contentType : undefined) ??
        ("stream" in descriptor ? descriptor.contentType : undefined) ??
        "application/octet-stream",
    );
    if (contentDisposition) c.header("Content-Disposition", contentDisposition);
    if (contentLength) c.header("Content-Length", contentLength);
    if (cacheControl) c.header("Cache-Control", cacheControl);
    if (etag) c.header("ETag", etag);
    return c.body(body as HonoBodyData, status as ContentfulStatusCode);
  }

  if ("headers" in descriptor) {
    const result = descriptor.headers.safeParse(payload);
    if (!result.success) {
      const message = `[respond] response headers mismatch for ${contract.operationId} (status ${status})`;
      getAppLogger().error(message, result.error);
      if (isDevOrTest) {
        throw new Error(`${message}: ${result.error.message}`);
      }
      return c.json({ ...structuredError(MessageCode.INTERNAL_ERROR), requestId: c.get("correlationId") }, 500);
    }
    for (const [key, value] of Object.entries((payload ?? {}) as Record<string, string>)) {
      c.header(key, value);
    }
    c.status(status as never);
    return c.body(null);
  }

  // json (default)
  const schema = (descriptor as { json: z.ZodTypeAny }).json;
  const serialized = serializeDates(payload);
  const result = schema.safeParse(serialized);
  if (!result.success) {
    const message = `[respond] response body mismatch for ${contract.operationId} (status ${status})`;
    getAppLogger().error(message, result.error);
    if (isDevOrTest) {
      throw new Error(`${message}: ${result.error.message}`);
    }
    // Production: never ship a payload that fails its own contract — a shape mismatch here is a
    // server bug, not something the caller should receive as a 200 with broken data.
    return c.json({ ...structuredError(MessageCode.INTERNAL_ERROR), requestId: c.get("correlationId") }, 500);
  }
  // Ship the PARSED payload, not the object that was handed in. Zod strips keys the schema does
  // not declare, and that stripped copy is the only version guaranteed to match the contract —
  // returning `serialized` validated the shape and then sent the unfiltered original anyway, so a
  // closed response schema documented a narrow body while the wide one went over the wire. That is
  // how `facultyId` reached every subject endpoint (commit db6c48a8e patched the one call site; this
  // closes the class). Extra keys are never intentional here: a contract that really carries dynamic
  // keys says so with `.passthrough()` or `z.record()`, both of which parse through untouched.
  return c.json(result.data as Record<string, unknown>, status as never);
}
