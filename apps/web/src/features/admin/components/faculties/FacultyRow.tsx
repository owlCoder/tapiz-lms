
export interface Faculty {
  id: number; name: string; shortName: string;
  plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null;
  logoUrl?: string | null; logoFileId?: string | null;
}
