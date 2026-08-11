import type { TenantContext } from "../../../Infrastructure/tenancy/tenantContext";
import type { CourseHealthDto } from "../../dto/courseHealth/CourseHealthDto";
import type { Result } from "../../../shared/result";

export interface ICourseHealthService {
  getSubjectHealth(subjectId: number, assistantId: number, tenant: TenantContext): Promise<Result<CourseHealthDto>>;
}
