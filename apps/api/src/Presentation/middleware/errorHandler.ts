import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { AppError } from "../../errors/AppError";

/** Global Hono error handler — registered via app.onError() */
export function errorHandler(err: unknown, c: Context): Response {
  if (err instanceof HTTPException) {
    return c.json({ message: err.message }, err.status);
  }
  if (err instanceof AppError) {
    return c.json({ message: err.message }, err.statusCode as any);
  }
  console.error("[Unhandled error]", err);
  return c.json({ message: "Greška na serveru" }, 500);
}

/** Inline helper for early-return error responses inside handlers */
export function sendError(c: Context, message: string, statusCode: number): Response {
  return c.json({ message }, statusCode as any);
}
