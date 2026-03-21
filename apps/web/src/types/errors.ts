import type { AxiosError } from "axios";

export interface ApiErrorBody {
  message?: string;
}

export type ApiAxiosError = AxiosError<ApiErrorBody>;

export function getErrorMessage(error: unknown, fallback = "Greška"): string {
  if (
    error &&
    typeof error === "object" &&
    "response" in error &&
    (error as ApiAxiosError).response?.data?.message
  ) {
    return (error as ApiAxiosError).response!.data!.message!;
  }
  return fallback;
}
