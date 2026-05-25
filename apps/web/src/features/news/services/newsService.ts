import type { NewsPost, NewsPostType } from "../models/NewsPost";

const LS_KEY = "tapiz_news_posts";

function read(): NewsPost[] {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) ?? "[]") as NewsPost[];
  } catch {
    return [];
  }
}

function write(posts: NewsPost[]): void {
  localStorage.setItem(LS_KEY, JSON.stringify(posts));
}

export const newsService = {
  listAll(): NewsPost[] {
    return read().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  listPublic(): NewsPost[] {
    return read()
      .filter((post) => post.published)
      .sort((a, b) => (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt));
  },

  create(input: { title: string; summary: string; content: string; type: NewsPostType; author: string }): NewsPost {
    const post: NewsPost = {
      id: crypto.randomUUID(),
      title: input.title.trim(),
      summary: input.summary.trim(),
      content: input.content.trim(),
      type: input.type,
      published: false,
      createdAt: new Date().toISOString(),
      publishedAt: null,
      author: input.author,
    };
    write([post, ...read()]);
    return post;
  },

  setPublished(id: string, published: boolean): void {
    const posts = read().map((post) =>
      post.id === id
        ? { ...post, published, publishedAt: published ? new Date().toISOString() : null }
        : post,
    );
    write(posts);
  },

  remove(id: string): void {
    write(read().filter((post) => post.id !== id));
  },
};
