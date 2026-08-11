import type { TenantContext } from "../../../Infrastructure/tenancy/tenantContext";
import type { CourseHealthSourceSnapshot } from "../../dto/courseHealth/CourseHealthDto";
import type { Result } from "../../../shared/result";

export interface ICourseHealthRepository {
  getSubjectSnapshot(subjectId: number, tenant: TenantContext): Promise<Result<CourseHealthSourceSnapshot | null>>;
}
