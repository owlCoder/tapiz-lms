import type { CreateSubjectDto } from "./CreateSubjectDto";

export interface CreateSubjectFromTemplateDto extends CreateSubjectDto {
  templateSubjectId: number;
  copyAssistantIds: number[];
}
