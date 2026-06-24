import type { NewsPost, NewsPostType } from "../../contracts/news/models/NewsPost";
import { newsApi } from "../../client/generatedApi";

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

/**
 * Delegates to the generated `NewsApi` client (`client/generatedApi.ts`), wired onto the same
 * `apiClient` singleton as `auth`/`institution` — this domain is on the RouteContract pilot, see
 * `apps/api/MIGRATIONPLAN.md`. Public method names/signatures are unchanged from the
 * hand-written-only version so consumers (`apps/web`) need no changes.
 */
export const newsService = {
  async listAll(): Promise<NewsPost[]> {
    const res = await newsApi.newsListAll();
    return res.data.map(mapPost);
  },

  async listPublic(): Promise<NewsPost[]> {
    const res = await newsApi.newsListPublic();
    return res.data.map(mapPost);
  },

  async create(input: NewsPayload): Promise<NewsPost> {
    const res = await newsApi.newsCreate(input);
    return mapPost(res.data);
  },

  async update(id: number, input: Partial<NewsPayload>): Promise<NewsPost> {
    const res = await newsApi.newsUpdate(id, input);
    return mapPost(res.data);
  },

  async setPublished(id: number, published: boolean): Promise<NewsPost> {
    return this.update(id, { published });
  },

  async remove(id: number): Promise<void> {
    await newsApi.newsDelete(id);
  },
};
