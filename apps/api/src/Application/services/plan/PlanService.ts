import type { Assistant } from "../../../Domain/models/Assistant";
import { hasPlanFeature, PLAN_LIMITS, PLAN_RANK, type FeatureKey, type PlanType } from "../../../Domain/types";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IPlanService } from "../../../Domain/services/plan/IPlanService";
import { getLicenseSnapshot, snapshotIsUsable } from "../../../Infrastructure/cache/licenseCache";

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

  async resolveEffectivePlanByInstitution(institution: { facultyId?: number | null; universityId?: number | null }): Promise<PlanType> {
    let plan: PlanType = "starter";

    const [facultySnapshot, universitySnapshot] = await Promise.all([
      institution.facultyId ? getLicenseSnapshot("faculty", institution.facultyId) : Promise.resolve(null),
      institution.universityId ? getLicenseSnapshot("university", institution.universityId) : Promise.resolve(null),
    ]);
    if (facultySnapshot && snapshotIsUsable(facultySnapshot)) plan = strongest(plan, facultySnapshot.plan);
    if (universitySnapshot && snapshotIsUsable(universitySnapshot)) plan = strongest(plan, universitySnapshot.plan);
    if (plan !== "starter") return plan;

    if (institution.facultyId) {
      const result = await this.facultyRepo.findById(institution.facultyId);
      if (result.ok && result.value?.licenseActive && !isExpired(result.value.licenseExpiresAt)) {
        plan = strongest(plan, result.value.plan as PlanType);
      }
    }
    if (institution.universityId) {
      const result = await this.universityRepo.findById(institution.universityId);
      if (result.ok && result.value?.licenseActive && !isExpired(result.value.licenseExpiresAt)) {
        plan = strongest(plan, result.value.plan as PlanType);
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
