import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  // AppError subclasses carry their own status code
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }
  console.error("[Unhandled error]", err);
  res.status(500).json({ message: "Greška na serveru" });
}

/** Helper: sends Result errors directly from routes */
export function sendError(res: Response, error: string, statusCode: number): void {
  res.status(statusCode).json({ message: error });
}
