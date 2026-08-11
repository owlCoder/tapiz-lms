import type { ICourseHealthRepository } from "../../../Domain/repositories/courseHealth/ICourseHealthRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { ICourseHealthService } from "../../../Domain/services/courseHealth/ICourseHealthService";
import type { TenantContext } from "../../../Infrastructure/tenancy/tenantContext";
import { MessageCode } from "../../../shared/errorCode";
import { ErrCode, type Result } from "../../../shared/result";
import type { CourseHealthDto } from "../../../Domain/dto/courseHealth/CourseHealthDto";
import { calculateCourseHealth } from "./courseHealthCalculator";

export class CourseHealthService implements ICourseHealthService {
  constructor(
    private readonly repo: ICourseHealthRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async getSubjectHealth(subjectId: number, assistantId: number, tenant: TenantContext): Promise<Result<CourseHealthDto>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);

    const snapshot = await this.repo.getSubjectSnapshot(subjectId, tenant);
    if (!snapshot.ok) return snapshot;
    if (!snapshot.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return { ok: true, value: calculateCourseHealth(snapshot.value) };
  }
}
