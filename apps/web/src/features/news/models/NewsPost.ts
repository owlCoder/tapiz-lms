export type NewsPostType = "maintenance" | "news" | "info";

export interface NewsPost {
  id: string;
  title: string;
  summary: string;
  content: string;
  type: NewsPostType;
  published: boolean;
  createdAt: string;
  publishedAt: string | null;
  author: string;
}
