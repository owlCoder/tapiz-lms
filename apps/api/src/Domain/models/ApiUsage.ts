export const API_USAGE_STATUS_CLASSES = ["2xx", "3xx", "4xx", "5xx"] as const;
export type ApiUsageStatusClass = (typeof API_USAGE_STATUS_CLASSES)[number];

export interface ApiUsageScope {
  universityId?: number;
  facultyId?: number;
}
export interface ApiUsageBucket {
  apiKeyId: number;
  universityId: number | null;
  facultyId: number | null;
  bucketStart: Date;
  operationId: string;
  statusClass: ApiUsageStatusClass;
  requestCount: number;
  latencySumMs: number;
  latencyMaxMs: number;
}

export interface ApiUsageFilter extends ApiUsageScope {
  apiKeyId?: number;
  from: Date;
  to: Date;
  operationId?: string;
  statusClass?: ApiUsageStatusClass;
}

export interface ApiUsageTotals {
  requests: number;
  success: number;
  redirects: number;
  clientErrors: number;
  serverErrors: number;
  latencySumMs: number;
  latencyMaxMs: number;
  averageLatencyMs: number;
}

export interface ApiUsageSeriesPoint {
  bucketStart: Date;
  requests: number;
  success: number;
  redirects: number;
  clientErrors: number;
  serverErrors: number;
  latencySumMs: number;
  latencyMaxMs: number;
  averageLatencyMs: number;
}

export interface ApiUsageQuota {
  apiKeyId: number;
  monthlyRequestBudget: number;
  warningThresholds: number[];
  enabled: boolean;
  createdBy: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiUsageAlert {
  id: number;
  apiKeyId: number;
  periodStart: string;
  threshold: number;
  observedRequests: number;
  budget: number;
  createdAt: Date;
  acknowledgedAt: Date | null;
  acknowledgedBy: number | null;
}

export interface ApiUsageSummary {
  from: Date;
  to: Date;
  totals: ApiUsageTotals;
  quota: { apiKeyId: number; budget: number; used: number; percentage: number; enabled: boolean } | null;
}
