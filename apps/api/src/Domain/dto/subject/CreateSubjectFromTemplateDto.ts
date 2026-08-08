import type { CreateSubjectDto } from "./CreateSubjectDto";
import type { SubjectTemplateCopyOptions } from "./SubjectTemplatePreview";

export interface CreateSubjectFromTemplateDto extends CreateSubjectDto, SubjectTemplateCopyOptions {
  templateSubjectId: number;
  copyAssistantIds: number[];
  /** Copy the template's materials (title/description/folder only — no file attachments) as unpublished. */
  copyMaterials: boolean;
}
