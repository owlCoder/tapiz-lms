export interface CreatePostTemplateDto {
  name: string;
  title?: string;
  content: string;
  subjectId?: number | null;
}

export interface UpdatePostTemplateDto {
  name?: string;
  title?: string;
  content?: string;
}
