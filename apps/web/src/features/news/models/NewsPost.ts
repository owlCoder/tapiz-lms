export type NewsPostType = "maintenance" | "news" | "info";

export interface NewsPost {
  id: number;
  title: string;
  summary: string;
  contentMarkdown: string;
  type: NewsPostType;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  authorId: number | null;
  authorRole: string;
}
