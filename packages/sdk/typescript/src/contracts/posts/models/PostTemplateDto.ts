export interface PostTemplateDto {
  id: number;
  assistant_id: number;
  subjectId: number | null;
  /** Label the assistant picks the template by; not the resulting post's title. */
  name: string;
  /** Pre-filled post title. May be empty when only the body is worth reusing. */
  title: string;
  /** Rich-text JSON, same shape as a post's `content`. */
  content: string;
  createdAt: string;
  updatedAt: string;
}
