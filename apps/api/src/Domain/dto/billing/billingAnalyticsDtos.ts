export interface MonthlyRevenueBucketDto {
  month: string; // "YYYY-MM"
  paidTotalMinor: number;
  paidCount: number;
  issuedTotalMinor: number;
  issuedCount: number;
}

export interface PlanBreakdownDto {
  plan: string | null;
  paidTotalMinor: number;
  paidCount: number;
}

export interface BoundTypeBreakdownDto {
  boundType: "faculty" | "university" | null;
  paidTotalMinor: number;
  paidCount: number;
}

export interface RecentPaidInvoiceDto {
  id: number;
  number: string | null;
  buyerName: string | null;
  plan: string | null;
  boundType: "faculty" | "university" | null;
  totalMinor: number;
  currency: string;
  paidAt: string;
}

export interface BillingAnalyticsKpisDto {
  currentMonthPaidMinor: number;
  previousMonthPaidMinor: number;
  momGrowthBps: number | null;
  ytdPaidTotalMinor: number;
  ytdPaidCount: number;
  outstandingTotalMinor: number;
  outstandingCount: number;
  overdueTotalMinor: number;
  allTimePaidTotalMinor: number;
}

export interface BillingAnalyticsDto {
  currency: string;
  months: MonthlyRevenueBucketDto[];
  byPlan: PlanBreakdownDto[];
  byBoundType: BoundTypeBreakdownDto[];
  kpis: BillingAnalyticsKpisDto;
  recentPaid: RecentPaidInvoiceDto[];
}
