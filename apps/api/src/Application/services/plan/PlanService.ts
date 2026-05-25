import type { Assistant } from "../../../Domain/models/Assistant";
import { PLAN_LIMITS, type FeatureKey, type PlanType } from "../../../Domain/types";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IPlanService } from "../../../Domain/services/plan/IPlanService";

function isExpired(expiresAt: Date | null | undefined): boolean {
  if (!expiresAt) return false;
  return expiresAt < new Date();
}

export class PlanService implements IPlanService {
  constructor(
    private readonly universityRepo: IUniversityRepository,
    private readonly facultyRepo: IFacultyRepository,
  ) {}

  async resolveEffectivePlanByInstitution(institution: { facultyId?: number | null; universityId?: number | null }): Promise<PlanType> {
    if (institution.facultyId) {
      const result = await this.facultyRepo.findById(institution.facultyId);
      if (result.ok && result.value?.licenseActive && !isExpired(result.value.licenseExpiresAt)) {
        return result.value.plan as PlanType;
      }
    }
    if (institution.universityId) {
      const result = await this.universityRepo.findById(institution.universityId);
      if (result.ok && result.value?.licenseActive && !isExpired(result.value.licenseExpiresAt)) {
        return result.value.plan as PlanType;
      }
    }
    return "starter";
  }

  async resolveEffectivePlan(assistant: Assistant): Promise<PlanType> {
    return this.resolveEffectivePlanByInstitution({
      facultyId: assistant.facultyId,
      universityId: assistant.universityId,
    });
  }

  hasFeature(plan: PlanType, feature: FeatureKey): boolean {
    const limits = PLAN_LIMITS[plan];
    return limits.features.includes("*") || limits.features.includes(feature);
  }

  canCreateSubject(plan: PlanType, currentCount: number): boolean {
    return currentCount < PLAN_LIMITS[plan].maxSubjects;
  }
}
