
export interface Faculty {
  id: number;
  universityId: number;
  name: string;
  shortName: string;
  city: string | null;
  contactEmail: string | null;
  website: string | null;
  /** Stored from the time of paid plans; nothing depends on it. */
  plan: "starter" | "pro" | "institution";
  licenseActive: boolean | null;
  licenseId?: number | null;
  licenseExpiresAt: Date | null;
  licenseUpdatedAt: Date | null;
  isActive: boolean | null;
  logoUrl: string | null;
  createdAt: Date | null;
  byosStorageEnabled?: boolean | null;
  byosStorageProviderId?: string | null;
}
