import type { PlanType } from "../types";

export interface University {
  id: number;
  name: string;
  shortName: string;
  city: string | null;
  country: string | null;
  contactEmail: string | null;
  website: string | null;
  plan: PlanType;
  licenseActive: boolean | null;
  licenseId?: number | null;
  licenseExpiresAt: Date | null;
  licenseUpdatedAt: Date | null;
  isActive: boolean | null;
  createdAt: Date | null;
  byosStorageEnabled?: boolean | null;
  byosStorageProviderId?: string | null;
  notificationRetentionMonths?: number | null;
  activityLogRetentionMonths?: number | null;
  auditLogRetentionMonths?: number | null;
  officeHoursRetentionMonths?: number | null;
  quizAttemptPayloadRetentionMonths?: number | null;
}
