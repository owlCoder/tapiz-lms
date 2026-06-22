import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { students, assistants, facultyManagers, superAdmins } from "../../db/schema/auth.schema";
import { faculties, universities } from "../../db/schema/institution.schema";
import type { UserRole } from "../../../Domain/types";
import type {
  IOAuthProfileRepository,
  OAuthLicenseBinding,
  OAuthProfileRow,
} from "../../../Domain/repositories/oauth/IOAuthProfileRepository";

export class OAuthProfileRepository implements IOAuthProfileRepository {
  constructor(private readonly db: Db) {}

  async getProfile(role: UserRole, userId: number): Promise<OAuthProfileRow | null> {
    if (role === "student") {
      const [row] = await this.db
        .select({ email: students.email, firstName: students.firstName, lastName: students.lastName, isActive: students.isActive, smer: students.smer, indexNumber: students.indexNumber, enrollmentYear: students.enrollmentYear, universityId: students.universityId, facultyId: students.facultyId })
        .from(students).where(eq(students.id, userId)).limit(1);
      return row ?? null;
    }
    if (role === "assistant") {
      const [row] = await this.db
        .select({ email: assistants.email, firstName: assistants.firstName, lastName: assistants.lastName, isActive: assistants.isActive, universityId: assistants.universityId, facultyId: assistants.facultyId })
        .from(assistants).where(eq(assistants.id, userId)).limit(1);
      return row ?? null;
    }
    if (role === "faculty_manager") {
      const [row] = await this.db
        .select({ email: facultyManagers.email, firstName: facultyManagers.firstName, lastName: facultyManagers.lastName, isActive: facultyManagers.isActive })
        .from(facultyManagers).where(eq(facultyManagers.id, userId)).limit(1);
      return row ?? null;
    }
    const [row] = await this.db
      .select({ email: superAdmins.email, firstName: superAdmins.firstName, lastName: superAdmins.lastName, isActive: superAdmins.isActive })
      .from(superAdmins).where(eq(superAdmins.id, userId)).limit(1);
    return row ?? null;
  }

  async getFacultyBinding(facultyId: number): Promise<OAuthLicenseBinding | null> {
    const [fac] = await this.db
      .select({ shortName: faculties.shortName, plan: faculties.plan, licenseActive: faculties.licenseActive, licenseExpiresAt: faculties.licenseExpiresAt, licenseUpdatedAt: faculties.licenseUpdatedAt })
      .from(faculties).where(eq(faculties.id, facultyId)).limit(1);
    return fac ?? null;
  }

  async getUniversityBinding(universityId: number): Promise<OAuthLicenseBinding | null> {
    const [uni] = await this.db
      .select({ shortName: universities.shortName, plan: universities.plan, licenseActive: universities.licenseActive, licenseExpiresAt: universities.licenseExpiresAt, licenseUpdatedAt: universities.licenseUpdatedAt })
      .from(universities).where(eq(universities.id, universityId)).limit(1);
    return uni ?? null;
  }
}
