import type { Assistant } from "../../../Domain/models/Assistant";
import { hasPlanFeature, PLAN_LIMITS, PLAN_RANK, type FeatureKey, type PlanType } from "../../../Domain/types";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IPlanService } from "../../../Domain/services/plan/IPlanService";
import type { Faculty } from "../../../Domain/models/Faculty";
import type { University } from "../../../Domain/models/University";
import { getLicenseSnapshot, snapshotIsUsable } from "../../../Infrastructure/cache/licenseCache";
import { findFacultyCached, findUniversityCached } from "../../../Infrastructure/cache/institutionRowCache";

function isExpired(expiresAt: Date | null | undefined): boolean {
  if (!expiresAt) return false;
  return expiresAt < new Date();
}

function strongest(a: PlanType, b: PlanType): PlanType {
  return PLAN_RANK[a] >= PLAN_RANK[b] ? a : b;
}

export class PlanService implements IPlanService {
  constructor(
    private readonly universityRepo: IUniversityRepository,
    private readonly facultyRepo: IFacultyRepository,
  ) {}

  /**
   * `prefetched` lets a caller that already loaded the institution rows (token building) pass
   * them in, so a sign-in does not read the same faculty/university twice.
   */
  async resolveEffectivePlanByInstitution(
    institution: { facultyId?: number | null; universityId?: number | null },
    prefetched?: { faculty: Faculty | null; university: University | null },
  ): Promise<PlanType> {
    let plan: PlanType = "starter";

    const [facultySnapshot, universitySnapshot] = await Promise.all([
      institution.facultyId ? getLicenseSnapshot("faculty", institution.facultyId) : Promise.resolve(null),
      institution.universityId ? getLicenseSnapshot("university", institution.universityId) : Promise.resolve(null),
    ]);
    if (facultySnapshot && snapshotIsUsable(facultySnapshot)) plan = strongest(plan, facultySnapshot.plan);
    if (universitySnapshot && snapshotIsUsable(universitySnapshot)) plan = strongest(plan, universitySnapshot.plan);
    if (plan !== "starter") return plan;

    if (institution.facultyId) {
      const faculty = prefetched ? prefetched.faculty : await findFacultyCached(this.facultyRepo, institution.facultyId);
      if (faculty?.licenseActive && !isExpired(faculty.licenseExpiresAt)) {
        plan = strongest(plan, faculty.plan as PlanType);
      }
    }
    if (institution.universityId) {
      const university = prefetched ? prefetched.university : await findUniversityCached(this.universityRepo, institution.universityId);
      if (university?.licenseActive && !isExpired(university.licenseExpiresAt)) {
        plan = strongest(plan, university.plan as PlanType);
      }
    }
    return plan;
  }

  async resolveEffectivePlan(assistant: Assistant): Promise<PlanType> {
    return this.resolveEffectivePlanByInstitution({
      facultyId: assistant.facultyId,
      universityId: assistant.universityId,
    });
  }

  hasFeature(plan: PlanType, feature: FeatureKey): boolean {
    return hasPlanFeature(plan, feature);
  }

  canCreateSubject(plan: PlanType, currentCount: number): boolean {
    return currentCount < PLAN_LIMITS[plan].maxSubjects;
  }
}
