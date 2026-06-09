import apiClient from "../../client/apiClient";
import type { NewsPost, NewsPostType } from "../../contracts/news/models/NewsPost";

type NewsPayload = {
  title: string;
  summary: string;
  contentMarkdown: string;
  type: NewsPostType;
  published?: boolean;
};

function mapPost(row: {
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
}): NewsPost {
  return row;
}

export const newsService = {
  async listAll(): Promise<NewsPost[]> {
    const res = await apiClient.get<NewsPost[]>("/news");
    return res.data.map(mapPost);
  },

  async listPublic(): Promise<NewsPost[]> {
    const res = await apiClient.get<NewsPost[]>("/news/public");
    return res.data.map(mapPost);
  },

  async create(input: NewsPayload): Promise<NewsPost> {
    const res = await apiClient.post<NewsPost>("/news", input);
    return mapPost(res.data);
  },

  async update(id: number, input: Partial<NewsPayload>): Promise<NewsPost> {
    const res = await apiClient.patch<NewsPost>(`/news/${id}`, input);
    return mapPost(res.data);
  },

  async setPublished(id: number, published: boolean): Promise<NewsPost> {
    return this.update(id, { published });
  },

  async remove(id: number): Promise<void> {
    await apiClient.delete(`/news/${id}`);
  },
};
