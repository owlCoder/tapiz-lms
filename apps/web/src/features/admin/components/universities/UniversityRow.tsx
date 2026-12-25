
export interface University {
  id: number; name: string; shortName: string; city: string | null;
  plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null; isActive: boolean | null;
}
