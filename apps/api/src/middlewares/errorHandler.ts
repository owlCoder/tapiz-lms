import { Request, Response, NextFunction } from "express";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error("[Unhandled error]", err);
  res.status(500).json({ message: "Greška na serveru" });
}

/** Helper: sends Result errors directly from routes */
export function sendError(res: Response, error: string, statusCode: number): void {
  res.status(statusCode).json({ message: error });
}
