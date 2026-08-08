import type { Result } from "../../../shared/result";
import type { SubjectTemplateCopyOptions, SubjectTemplateCopyResult, SubjectTemplatePreview } from "../../dto/subject/SubjectTemplatePreview";

export interface ISubjectTemplateRepository {
  preview(templateSubjectId: number, templateOwnerId: number, requesterId: number, targetAcademicYear: string): Promise<Result<SubjectTemplatePreview>>;
  copy(
    templateSubjectId: number,
    targetSubjectId: number,
    templateOwnerId: number,
    targetAssistantId: number,
    targetAcademicYear: string,
    options: Required<SubjectTemplateCopyOptions>,
  ): Promise<Result<SubjectTemplateCopyResult>>;
}
