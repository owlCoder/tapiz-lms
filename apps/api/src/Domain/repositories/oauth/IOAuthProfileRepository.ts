import type { UserRole } from "../../types";

/**
 * Profile row read for OAuth userinfo. `smer`/`indexNumber`/`enrollmentYear`
 * are student-only and absent (undefined) for other roles. `universityId`/
 * `facultyId` are present for student/assistant rows only.
 */
export type OAuthProfileRow = {
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean | null;
  universityId?: number | null;
  facultyId?: number | null;
  smer?: string;
  indexNumber?: number;
  enrollmentYear?: number;
};

/** Denormalized license snapshot read off a faculty/university row. */
export type OAuthLicenseBinding = {
  shortName: string | null;
  plan: string | null;
  licenseActive: boolean | null;
  licenseExpiresAt: Date | null;
  licenseUpdatedAt: Date | null;
};

/**
 * Persistence port for OAuth profile + license-snapshot reads.
 * Keeps the Application-layer OAuthService free of db/schema access.
 */
export interface IOAuthProfileRepository {
  /** Profile claims for the given role's user table, or null if not found. */
  getProfile(role: UserRole, userId: number): Promise<OAuthProfileRow | null>;
  /** Faculty license snapshot (incl. short name), or null if not found. */
  getFacultyBinding(facultyId: number): Promise<OAuthLicenseBinding | null>;
  /** University license snapshot (incl. short name), or null if not found. */
  getUniversityBinding(universityId: number): Promise<OAuthLicenseBinding | null>;
}
