import type { NewsPostType } from "../../models/NewsPost";

export interface CreateNewsPostDto {
  title: string;
  summary: string;
  contentMarkdown: string;
  type: NewsPostType;
  published?: boolean;
}

