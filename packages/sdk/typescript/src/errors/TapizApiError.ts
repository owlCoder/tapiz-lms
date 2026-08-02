import axios from "axios";

export interface TapizApiErrorPayload {
  message: string;
  status?: number;
  code?: string;
  details?: unknown;
  requestId?: string;
  cause?: unknown;
}

export class TapizApiError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly details?: unknown;
  readonly requestId?: string;

  constructor(payload: TapizApiErrorPayload) {
    super(payload.message);
    this.name = "TapizApiError";
    this.status = payload.status;
    this.code = payload.code;
    this.details = payload.details;
    this.requestId = payload.requestId;
    if (payload.cause !== undefined) {
      this.cause = payload.cause;
    }
  }
}

const pickMessage = (data: unknown, fallback: string): string => {
  if (typeof data === "string" && data.trim()) return data;
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of ["message", "error", "detail", "title"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) return value;
    }
  }
  return fallback;
};

export function toTapizApiError(error: unknown): TapizApiError {
  if (error instanceof TapizApiError) return error;

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data;
    const fallback = status ? `Tapiz API request failed with status ${status}` : error.message || "Tapiz API request failed";
    const code = data && typeof data === "object" && typeof (data as Record<string, unknown>).code === "string"
      ? ((data as Record<string, unknown>).code as string)
      : error.code;
    const requestId = data && typeof data === "object" && typeof (data as Record<string, unknown>).requestId === "string"
      ? ((data as Record<string, unknown>).requestId as string)
      : undefined;

    return new TapizApiError({
      message: pickMessage(data, fallback),
      status,
      code,
      details: data,
      requestId,
      cause: error,
    });
  }

  if (error instanceof Error) {
    return new TapizApiError({ message: error.message, cause: error });
  }

  return new TapizApiError({ message: "Unknown Tapiz API error", details: error });
}
