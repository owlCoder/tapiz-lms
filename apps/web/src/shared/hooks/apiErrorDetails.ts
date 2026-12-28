import type { ApiErrorBody } from "@tapizlabs/sdk/contracts";

// The SDK throws TapizApiError (`status`, `code`, `details`); `response` covers plain axios errors.
interface ApiErrorLike { status?: number; code?: string; message?: string; details?: unknown; response?: { status?: number; data?: ApiErrorBody }; }
export function getApiErrorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const value = error as ApiErrorLike;
  return value.status ?? value.response?.status;
}
export function getApiErrorMessage(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const value = error as ApiErrorLike;
  if (typeof value.message === "string" && value.message) return value.message;
  return value.response?.data?.message ?? null;
}
