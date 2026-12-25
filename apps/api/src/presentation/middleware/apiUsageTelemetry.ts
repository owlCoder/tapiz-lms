import type { ApiUsageStatusClass } from "../../Domain/models/ApiUsage";

export function classifyStatus(status: number): ApiUsageStatusClass {
  if (status >= 200 && status < 300) return "2xx";
  if (status >= 300 && status < 400) return "3xx";
  if (status >= 400 && status < 500) return "4xx";
  return "5xx";
}
