import { useEffect, useMemo, useState } from "react";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { Navbar } from "../../features/landing/components/navbar/Navbar";
import { newsService } from "../../features/news/services/newsService";
import type { NewsPost, NewsPostType } from "../../features/news/models/NewsPost";
import { renderMarkdownToHtml } from "../../features/news/utils/markdown";
import * as Icon from "../../shared/components/icons";
import { PageHeader } from "../../shared/components/shared/PageHeader";

const TYPE_LABEL: Record<NewsPostType, string> = {
  maintenance: "Odrzavanje",
  news: "Vesti",
  info: "Informacije",
};

const FIRST_IMAGE_REGEX = /!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/i;

function extractFirstImage(markdown: string): string {
  const match = markdown.match(FIRST_IMAGE_REGEX);
  return match?.[1] ?? "";
}

function getFallbackImageClass(type: NewsPostType): string {
  if (type === "maintenance") return "bg-gradient-to-br from-[#4f7ab7] to-[#5e8fd6]";
  if (type === "info") return "bg-gradient-to-br from-[#6f9e95] to-[#8fb7af]";
  return "bg-gradient-to-br from-[#7e74be] to-[#9388cc]";
}

function previewSummary(summary: string): string {
  const value = summary.trim();
  if (value.length <= 170) return value;
  return `${value.slice(0, 167)}...`;
}

const TAG_CLASS = "inline-block px-2 py-0.5 border border-primary-300 text-primary-300 font-mono uppercase tracking-[.12em] text-[0.68rem]";

export default function NewsPage() {
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<NewsPost | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        const data = await newsService.listPublic();
        setPosts(data);
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, []);

  useEffect(() => {
    if (!selectedPost) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedPost(null);
    };
    document.body.classList.add("news-modal-open");
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.classList.remove("news-modal-open");
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedPost]);

  const cards = useMemo(() => {
    return posts.map((post) => ({
      ...post,
      previewImage: extractFirstImage(post.contentMarkdown),
    }));
  }, [posts]);

  return (
    <>
      <SEOHead title="News" description="Tapiz najnovije vesti i najave odrzavanja." canonical="/news" />
      <div className="landing-shell min-h-screen bg-ink-100">
        <Navbar />
        <div className="mx-auto max-w-7xl px-4 py-10 pt-24">
          <PageHeader
            icon={<Icon.FileText size={18} />}
            title="Vesti i obavestenja"
            subtitle="Tapiz newsroom"
            className="mb-3"
          />
          <p className="text-sm text-txt-3 mt-2 mb-8">Kratak pregled vesti. Klik na karticu otvara celu objavu.</p>

          {loading && <div className="text-sm text-txt-3">Ucitavanje...</div>}
          {!loading && cards.length === 0 && (
            <div className="border border-dashed border-border-hi p-8 text-center text-sm text-txt-3">
              Trenutno nema objavljenih vesti.
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {cards.map((post) => (
              <article
                key={post.id}
                className="border border-border bg-ink-200 cursor-pointer overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-border-hi focus-visible:-translate-y-1 focus-visible:border-border-hi"
                onClick={() => setSelectedPost(post)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedPost(post);
                  }
                }}
              >
                {post.previewImage ? (
                  <img src={post.previewImage} alt={post.title} className="block w-full h-46 object-cover border-b border-border" loading="lazy" />
                ) : (
                  <div className={`w-full h-46 border-b border-border ${getFallbackImageClass(post.type)}`} />
                )}
                <div className="p-4">
                  <div className="flex items-center gap-2 text-xs">
                    <span className={TAG_CLASS}>{TYPE_LABEL[post.type]}</span>
                    <span className="text-txt-4">{new Date(post.publishedAt ?? post.createdAt).toLocaleDateString()}</span>
                  </div>
                  <h2 className="mt-3 text-txt-1 font-display text-[1.2rem] leading-tight">{post.title}</h2>
                  <p className="mt-2 text-[0.92rem] leading-[1.45] text-txt-3">{previewSummary(post.summary)}</p>
                  <span className="inline-block mt-3 text-[0.84rem] font-semibold text-primary-300">Procitaj vest</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {selectedPost && (
        <div className="fixed inset-0 z-70 bg-black/65 backdrop-blur-[2px] p-4 flex items-start justify-center overflow-y-auto" onClick={() => setSelectedPost(null)}>
          <div className="w-full max-w-[900px] mt-[4.5rem] mb-4 border border-border-hi bg-ink-200 p-[1.1rem]" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="ml-auto inline-block border border-border bg-ink-300 text-txt-2 text-[0.8rem] px-3 py-1" onClick={() => setSelectedPost(null)} aria-label="Zatvori vest">
              Zatvori
            </button>
            <div className="mt-3 flex items-center gap-2">
              <span className={TAG_CLASS}>{TYPE_LABEL[selectedPost.type]}</span>
              <span className="text-txt-4 text-xs">{new Date(selectedPost.publishedAt ?? selectedPost.createdAt).toLocaleDateString()}</span>
            </div>
            <h2 className="text-2xl font-display font-bold text-txt-1 mt-3">{selectedPost.title}</h2>
            <p className="text-sm text-txt-3 mt-2">{selectedPost.summary}</p>
            <div
              className="news-markdown-preview mt-5"
              dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(selectedPost.contentMarkdown) }}
            />
          </div>
        </div>
      )}
    </>
  );
}
