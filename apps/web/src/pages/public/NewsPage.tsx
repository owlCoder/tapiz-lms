import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { newsService } from "../../features/news/services/newsService";
import type { NewsPost, NewsPostType } from "../../features/news/models/NewsPost";
import { renderMarkdownToHtml } from "../../features/news/utils/markdown";

const TYPE_LABEL: Record<NewsPostType, string> = {
  maintenance: "Održavanje",
  news: "Vesti",
  info: "Informacije",
};

export default function NewsPage() {
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      try {
        setPosts(await newsService.listPublic());
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, []);

  return (
    <>
      <SEOHead title="News" description="Tapiz najnovije vesti i najave održavanja." canonical="/news" />
      <div className="min-h-screen bg-ink-100">
        <div className="mx-auto max-w-4xl px-4 py-10">
          <div className="mb-8 flex items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="text-xs font-mono tracking-[.18em] text-primary-300 uppercase">Tapiz newsroom</p>
              <h1 className="text-3xl font-display font-bold text-txt-1 mt-2">Vesti i obaveštenja</h1>
            </div>
            <Link to="/" className="text-sm text-txt-3 hover:text-primary-300 transition-colors">Nazad</Link>
          </div>

          {loading && <div className="text-sm text-txt-3">Učitavanje...</div>}
          {!loading && posts.length === 0 && (
            <div className="border border-dashed border-border-hi p-8 text-center text-sm text-txt-3">
              Trenutno nema objavljenih vesti.
            </div>
          )}

          <div className="space-y-4">
            {posts.map((post) => (
              <article key={post.id} className="border border-border bg-ink-200 p-5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 border border-primary-300 text-primary-300 font-mono uppercase tracking-[.12em]">
                    {TYPE_LABEL[post.type]}
                  </span>
                  <span className="text-txt-4">{new Date(post.publishedAt ?? post.createdAt).toLocaleDateString()}</span>
                </div>
                <h2 className="text-xl font-display font-semibold text-txt-1 mt-3">{post.title}</h2>
                <p className="text-sm text-txt-3 mt-2">{post.summary}</p>
                <div
                  className="news-markdown-preview mt-4"
                  dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(post.contentMarkdown) }}
                />
              </article>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

