import type { NewsPostType } from "../../models/NewsPost";

export interface UpdateNewsPostDto {
  title?: string;
  summary?: string;
  contentMarkdown?: string;
  type?: NewsPostType;
  published?: boolean;
}

