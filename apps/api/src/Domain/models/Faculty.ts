import type { PlanType } from "@Domain/types";

export interface Faculty {
  id: number;
  universityId: number;
  name: string;
  shortName: string;
  city: string | null;
  contactEmail: string | null;
  website: string | null;
  plan: PlanType;
  licenseActive: boolean | null;
  licenseExpiresAt: Date | null;
  licenseUpdatedAt: Date | null;
  isActive: boolean | null;
  logoUrl: string | null;
  createdAt: Date | null;
}
