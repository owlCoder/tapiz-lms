import type { Result } from "../../../shared/result";
import type { CreateSubjectFromTemplateDto } from "../../dto/subject/CreateSubjectFromTemplateDto";
import type { SubjectFromTemplateResult } from "../../dto/subject/SubjectFromTemplateResult";
import type { PlanType } from "../../types";
import type { SubjectTemplatePreview } from "../../dto/subject/SubjectTemplatePreview";

export interface ISubjectTemplateService {
  preview(assistantId: number, templateSubjectId: number, targetAcademicYear: string): Promise<Result<SubjectTemplatePreview>>;
  createFromTemplate(
    assistantId: number,
    dto: CreateSubjectFromTemplateDto,
    plan?: PlanType,
  ): Promise<Result<SubjectFromTemplateResult>>;
}
