import type { Assistant } from "../../../Domain/models/Assistant";
import { PLAN_LIMITS, type FeatureKey, type PlanType } from "../../../Domain/types";
import type { UniversityRepository } from "../../../Infrastructure/repositories/institution/UniversityRepository";
import type { FacultyRepository } from "../../../Infrastructure/repositories/institution/FacultyRepository";

function isExpired(expiresAt: Date | null | undefined): boolean {
  if (!expiresAt) return false;
  return expiresAt < new Date();
}

export class PlanService {
  constructor(
    private readonly universityRepo: UniversityRepository,
    private readonly facultyRepo: FacultyRepository,
  ) {}

  async resolveEffectivePlan(assistant: Assistant): Promise<PlanType> {
    if (assistant.universityId) {
      const result = await this.universityRepo.findById(assistant.universityId);
      if (result.ok && result.value?.licenseActive && !isExpired(result.value.licenseExpiresAt)) {
        return result.value.plan as PlanType;
      }
    }
    if (assistant.facultyId) {
      const result = await this.facultyRepo.findById(assistant.facultyId);
      if (result.ok && result.value?.licenseActive && !isExpired(result.value.licenseExpiresAt)) {
        return result.value.plan as PlanType;
      }
    }
    return assistant.plan;
  }

  hasFeature(plan: PlanType, feature: FeatureKey): boolean {
    const limits = PLAN_LIMITS[plan];
    return limits.features.includes("*") || limits.features.includes(feature);
  }

  canCreateSubject(plan: PlanType, currentCount: number): boolean {
    return currentCount < PLAN_LIMITS[plan].maxSubjects;
  }
}
