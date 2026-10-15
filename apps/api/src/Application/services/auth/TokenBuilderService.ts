import bcrypt from "bcrypt";
import type { ITokenService } from "../../../Domain/services/auth/token/ITokenService";
import type { PlanService } from "../plan/PlanService";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { Assistant } from "../../../Domain/models/Assistant";
import type { Student } from "../../../Domain/models/Student";
import type { FacultyManager } from "../../../Domain/models/FacultyManager";
import type { SuperAdmin } from "../../../Domain/models/SuperAdmin";
import type { Faculty } from "../../../Domain/models/Faculty";
import type { University } from "../../../Domain/models/University";
import { findFacultyCached, findUniversityCached } from "../../../Infrastructure/cache/institutionRowCache";

// Same bcrypt delay for non-existing users to mitigate email timing leaks.
const DUMMY_HASH = "$2b$12$invalidhashfortimingnoopXXXXXXXXXXXXXXXXXX";

export class TokenBuilderService {
  constructor(
    readonly tokenService: ITokenService,
    private readonly planService: PlanService,
    private readonly universityRepo: IUniversityRepository,
    private readonly facultyRepo: IFacultyRepository,
  ) {}

  async comparePasswordOrDummy(password: string, hash?: string | null): Promise<boolean> {
    if (!hash) {
      await bcrypt.compare(password, DUMMY_HASH);
      return false;
    }
    return bcrypt.compare(password, hash);
  }

  /** Faculty + university rows for a token, read through the short-lived institution cache. */
  private async loadInstitution(ids: { facultyId?: number | null; universityId?: number | null }): Promise<{ faculty: Faculty | null; university: University | null }> {
    const [faculty, university] = await Promise.all([
      ids.facultyId ? findFacultyCached(this.facultyRepo, ids.facultyId) : Promise.resolve(null),
      ids.universityId ? findUniversityCached(this.universityRepo, ids.universityId) : Promise.resolve(null),
    ]);
    return { faculty, university };
  }

  resolvePlanExpiry(faculty: Faculty | null, university: University | null): string | null {
    const now = new Date();
    if (faculty?.licenseActive && (!faculty.licenseExpiresAt || faculty.licenseExpiresAt > now)) {
      return faculty.licenseExpiresAt ? faculty.licenseExpiresAt.toISOString() : null;
    }
    if (university?.licenseActive && (!university.licenseExpiresAt || university.licenseExpiresAt > now)) {
      return university.licenseExpiresAt ? university.licenseExpiresAt.toISOString() : null;
    }
    return null;
  }

  async buildAssistantToken(assistant: Assistant): Promise<{ token: string; facultyLogoUrl: string | null }> {
    const institution = { facultyId: assistant.facultyId, universityId: assistant.universityId };
    const { faculty, university } = await this.loadInstitution(institution);
    const effectivePlan = await this.planService.resolveEffectivePlanByInstitution(institution, { faculty, university });
    const planExpiresAt = this.resolvePlanExpiry(faculty, university);

    const token = this.tokenService.generateToken(
      assistant.id,
      assistant.email,
      "assistant",
      assistant.firstName,
      assistant.lastName,
      effectivePlan,
      {
        universityId: assistant.universityId,
        universityShortName: university?.shortName ?? null,
        universityName: university?.name ?? null,
        facultyId: assistant.facultyId,
        facultyShortName: faculty?.shortName ?? null,
        facultyName: faculty?.name ?? null,
        departmentId: assistant.departmentId,
        chairId: assistant.chairId,
        planExpiresAt,
      },
    );
    return { token, facultyLogoUrl: faculty?.logoUrl ?? null };
  }

  async buildStudentToken(student: Student): Promise<{ token: string; facultyLogoUrl: string | null }> {
    const institution = { facultyId: student.facultyId, universityId: student.universityId };
    const { faculty, university } = await this.loadInstitution(institution);
    const effectivePlan = await this.planService.resolveEffectivePlanByInstitution(institution, { faculty, university });
    const planExpiresAt = this.resolvePlanExpiry(faculty, university);

    const token = this.tokenService.generateToken(student.id, student.email, "student", student.firstName, student.lastName, effectivePlan, {
      universityId: student.universityId ?? null,
      universityShortName: university?.shortName ?? null,
      universityName: university?.name ?? null,
      facultyId: student.facultyId ?? null,
      facultyShortName: faculty?.shortName ?? null,
      facultyName: faculty?.name ?? null,
      departmentId: null,
      chairId: null,
      planExpiresAt,
    });
    return { token, facultyLogoUrl: faculty?.logoUrl ?? null };
  }

  buildSuperAdminToken(admin: SuperAdmin): string {
    return this.tokenService.generateToken(
      admin.id,
      admin.email,
      "super_admin",
      admin.firstName,
      admin.lastName,
      "institution",
      {
        universityId: null,
        universityShortName: null,
        universityName: null,
        facultyId: null,
        facultyShortName: null,
        facultyName: null,
        departmentId: null,
        chairId: null,
        planExpiresAt: null,
      },
    );
  }

  async buildFacultyManagerToken(manager: FacultyManager): Promise<{ token: string; facultyLogoUrl: string | null }> {
    const faculty = await findFacultyCached(this.facultyRepo, manager.facultyId);
    const univId = faculty?.universityId ?? null;
    const university = univId ? await findUniversityCached(this.universityRepo, univId) : null;
    const fmPlan = await this.planService.resolveEffectivePlanByInstitution({ facultyId: manager.facultyId, universityId: univId }, { faculty, university });
    const planExpiresAt = this.resolvePlanExpiry(faculty, university);

    const token = this.tokenService.generateToken(
      manager.id,
      manager.email,
      "faculty_manager",
      manager.firstName,
      manager.lastName,
      fmPlan,
      {
        universityId: univId,
        universityShortName: university?.shortName ?? null,
        universityName: university?.name ?? null,
        facultyId: manager.facultyId,
        facultyShortName: faculty?.shortName ?? null,
        facultyName: faculty?.name ?? null,
        departmentId: null,
        chairId: null,
        planExpiresAt,
      },
    );
    return { token, facultyLogoUrl: faculty?.logoUrl ?? null };
  }
}
