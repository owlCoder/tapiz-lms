import type { ApiErrorBody } from "@tapizlabs/sdk/contracts";

interface ApiErrorLike { code?: string; message?: string; details?: unknown; response?: { status?: number; data?: ApiErrorBody }; }
export function getApiErrorStatus(error: unknown): number | undefined {
  return error && typeof error === "object" && "response" in error ? (error as ApiErrorLike).response?.status : undefined;
}
export function getApiErrorMessage(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const value = error as ApiErrorLike;
  if (typeof value.message === "string" && value.message) return value.message;
  return value.response?.data?.message ?? null;
}
