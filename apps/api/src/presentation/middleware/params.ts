import type { Context } from "hono";
import { sendError } from "./errorHandler";
import { structuredError } from "../../shared/result";
import { MessageCode } from "../../shared/errorCode";

/** Parse a Hono route param (always string) to int. Returns NaN on invalid input. */
export function intParam(p: string): number {
  return parseStrictInt(p);
}

/** Parse an optional query string value to int. Returns NaN if missing or non-numeric. */
export function intQuery(p: string | undefined): number {
  if (p === undefined || p === "") return NaN;
  return parseStrictInt(p);
}

function parseStrictInt(value: string): number {
  if (!/^[+-]?\d+$/.test(value)) return NaN;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : NaN;
}

/**
 * Require a set of fields from a parsed JSON body.
 * Returns the body typed as Record<string, unknown>, or sends a 400 and returns null.
 *
 * Usage:
 *   const body = await requireBody(c, "email", "password");
 *   if (!body) return;
 */
export async function requireBody<T extends string>(
  c: Context,
  ...fields: T[]
): Promise<Record<T, unknown> | null> {
  let body: Record<string, unknown>;
  try {
    body = await c.req.json();
  } catch {
    sendError(c, structuredError(MessageCode.INVALID_JSON), 400);
    return null;
  }
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || body[f] === "");
  if (missing.length > 0) {
    sendError(c, `Polja su obavezna: ${missing.join(", ")}`, 400);
    return null;
  }
  return body as Record<T, unknown>;
}

/**
 * Require an integer query param. Sends 400 and returns null if missing/invalid.
 */
export function requireIntQuery(c: Context, name: string): number | null {
  const val = intQuery(c.req.query(name));
  if (isNaN(val)) {
    sendError(c, `${name} je obavezan i mora biti broj`, 400);
    return null;
  }
  return val;
}

/**
 * Parse ?page= and ?limit= from a Hono request query into a validated PageQuery.
 * Clamps and defaults are handled inside parsePageQuery.
 */
export { parsePageQuery } from "../../shared/pagination";
