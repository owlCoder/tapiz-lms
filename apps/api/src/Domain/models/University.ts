import type { PlanType } from "@Domain/types";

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
  licenseExpiresAt: Date | null;
  licenseUpdatedAt: Date | null;
  isActive: boolean | null;
  createdAt: Date | null;
}
