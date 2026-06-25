import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { z } from "zod";

type HonoBodyData = string | ArrayBuffer | ReadableStream | Uint8Array<ArrayBuffer>;
import { getAppLogger } from "../../Infrastructure/logging/appLogger";
import type { ContractResponseDescriptor, RouteContract } from "./defineContract";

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
            ? BodyInit
            : never;

/** Recursively converts `Date` instances to ISO strings so the payload matches the wire/schema shape before validation. */
export function serializeDates<T>(value: T): T {
  if (value instanceof Date) return value.toISOString() as unknown as T;
  if (Array.isArray(value)) return value.map(serializeDates) as unknown as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, serializeDates(v)])) as T;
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
    return new Response(null, { status });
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
    const contentType =
      ("binary" in descriptor ? descriptor.contentType : undefined) ??
      ("stream" in descriptor ? descriptor.contentType : undefined) ??
      "application/octet-stream";
    c.header("Content-Type", contentType);
    return c.body(payload as HonoBodyData, status as ContentfulStatusCode);
  }

  if ("headers" in descriptor) {
    const result = descriptor.headers.safeParse(payload);
    if (!result.success) {
      const message = `[respond] response headers mismatch for ${contract.operationId} (status ${status})`;
      getAppLogger().error(message, result.error);
      if (isDevOrTest) {
        throw new Error(`${message}: ${result.error.message}`);
      }
      return c.json({ message: "Greška na serveru" }, 500);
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
    return c.json({ message: "Greška na serveru" }, 500);
  }
  return c.json(serialized as Record<string, unknown>, status as never);
}
