import type { AxiosError } from "axios";

export interface ApiErrorBody {
  message?: string;
  error?: string;
}

export type ApiAxiosError = AxiosError<ApiErrorBody>;

export function getErrorMessage(error: unknown, fallback = "Greška"): string {
  const axiosErr = error as ApiAxiosError;
  return axiosErr?.response?.data?.message ?? fallback;
}
