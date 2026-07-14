import type { Result } from "../../../shared/result";
import type { CreateSubjectFromTemplateDto } from "../../dto/subject/CreateSubjectFromTemplateDto";
import type { SubjectFromTemplateResult } from "../../dto/subject/SubjectFromTemplateResult";
import type { PlanType } from "../../types";

export interface ISubjectTemplateService {
  createFromTemplate(
    assistantId: number,
    dto: CreateSubjectFromTemplateDto,
    plan?: PlanType,
  ): Promise<Result<SubjectFromTemplateResult>>;
}
