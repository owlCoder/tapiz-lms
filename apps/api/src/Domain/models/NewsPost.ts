export type NewsPostType = "maintenance" | "news" | "info";

export class NewsPost {
  id!: number;
  title!: string;
  summary!: string;
  contentMarkdown!: string;
  type!: NewsPostType;
  published!: boolean;
  authorId!: number | null;
  authorRole!: string;
  createdAt!: Date;
  updatedAt!: Date;
  publishedAt!: Date | null;
}

