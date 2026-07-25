export interface CreatePostTemplateDto {
  name: string;
  title?: string;
  content: string;
}

export interface UpdatePostTemplateDto {
  name?: string;
  title?: string;
  content?: string;
}
