import type { CreateSubjectDto } from "./CreateSubjectDto";

export interface CreateSubjectFromTemplateDto extends CreateSubjectDto {
  templateSubjectId: number;
  copyAssistantIds: number[];
  /** Copy the template's materials (title/description/folder only — no file attachments) as unpublished. */
  copyMaterials: boolean;
}
