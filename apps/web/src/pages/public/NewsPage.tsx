import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { Navbar } from "../../features/landing/components/navbar/Navbar";
import { newsService } from "../../features/news/services/newsService";
import type { NewsPost, NewsPostType } from "../../features/news/models/NewsPost";
import { renderMarkdownToHtml } from "../../features/news/utils/markdown";
import * as Icon from "../../shared/components/icons";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { useNamespace } from "../../i18n/useNamespace";
import { matchesQuery } from "../../utils/search";

const FIRST_IMAGE_REGEX = /!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/i;

const LOCALE_MAP: Record<string, string> = {
  sr: "sr-Latn-RS",
  "sr-Cyrl": "sr-Cyrl-RS",
  en: "en-GB",
  hu: "hu-HU",
  fr: "fr-FR",
};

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
  const { t, i18n } = useNamespace("misc");
  const navigate = useNavigate();
  const { id: postId } = useParams<{ id: string }>();
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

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
    if (!postId) return;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [postId]);

  const cards = useMemo(() => {
    return posts.map((post) => ({
      ...post,
      previewImage: extractFirstImage(post.contentMarkdown),
    }));
  }, [posts]);

  const selectedPost = useMemo(() => {
    if (!postId) return null;
    return posts.find((post) => String(post.id) === postId) ?? null;
  }, [posts, postId]);

  const typeLabel: Record<NewsPostType, string> = useMemo(() => ({
    maintenance: t("news.types.maintenance"),
    news: t("news.types.news"),
    info: t("news.types.info"),
  }), [t]);

  const isDetail = Boolean(postId);
  const canonical = isDetail ? `/news/${postId}` : "/news";
  const locale = LOCALE_MAP[i18n.language] ?? "sr-Latn-RS";
  const filteredCards = useMemo(() => {
    const value = query.trim();
    if (!value) return cards;
    return cards.filter((post) =>
      matchesQuery(value, post.title, post.summary, typeLabel[post.type], post.contentMarkdown)
    );
  }, [cards, query, typeLabel]);
  const isSingle = !isDetail && filteredCards.length === 1;

  const formatPostDate = (value: string) =>
    new Date(value).toLocaleDateString(locale, { year: "numeric", month: "numeric", day: "numeric" });

  return (
    <>
      <SEOHead title={t("news.metaTitle")} description={t("news.metaDescription")} canonical={canonical} />
      <div className="min-h-screen bg-ink-100">
        <Navbar />
        <div className="mx-auto max-w-[1600px] px-4 py-10 pt-24 md:px-6">
          <PageHeader
            icon={<Icon.FileText size={18} />}
            title={t("news.title")}
            subtitle={t("news.label")}
            className="mb-3"
          />
          {!isDetail && <p className="text-sm text-txt-3 mt-2 mb-8">{t("news.listIntro")}</p>}

          {!isDetail && (
            <div className="relative mb-5 max-w-xl">
              <Icon.Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-txt-4" />
              <input
                className="input-field pl-9"
                placeholder={t("news.searchPlaceholder")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          )}

          {loading && !isDetail && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="border border-border bg-ink-200 animate-pulse">
                  <div className="h-46 border-b border-border bg-ink-300" />
                  <div className="p-4 space-y-3">
                    <div className="h-4 w-40 bg-ink-300" />
                    <div className="h-6 w-[90%] bg-ink-300" />
                    <div className="h-4 w-[75%] bg-ink-300" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && cards.length === 0 && !isDetail && (
            <div className="border border-dashed border-border-hi p-8 text-center text-sm text-txt-3">
              {t("news.empty")}
            </div>
          )}

          {!isDetail && !loading && filteredCards.length > 0 && (
            <div className={isSingle ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3"}>
              {filteredCards.map((post) => (
                <article
                  key={post.id}
                  className={`border border-border bg-ink-200 cursor-pointer overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-border-hi focus-visible:-translate-y-1 focus-visible:border-border-hi ${isSingle ? "md:grid md:grid-cols-[minmax(280px,38%)_1fr]" : ""}`}
                  onClick={() => navigate(`/news/${post.id}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/news/${post.id}`);
                    }
                  }}
                >
                  {post.previewImage ? (
                    <img src={post.previewImage} alt={post.title} className={`block w-full object-cover border-b border-border ${isSingle ? "h-full min-h-56 md:border-r md:border-b-0" : "h-46"}`} loading="lazy" />
                  ) : (
                    <div className={`w-full border-b border-border ${isSingle ? "h-full min-h-56 md:border-r md:border-b-0" : "h-46"} ${getFallbackImageClass(post.type)}`} />
                  )}
                  <div className="p-4">
                    <div className="flex items-center gap-2 text-xs">
                      <span className={TAG_CLASS}>{typeLabel[post.type]}</span>
                      <span className="text-txt-4">{formatPostDate(post.publishedAt ?? post.createdAt)}</span>
                    </div>
                    <h2 className="mt-3 text-txt-1 font-display text-[1.2rem] leading-tight">{post.title}</h2>
                    <p className="mt-2 text-[0.92rem] leading-[1.45] text-txt-3">{previewSummary(post.summary)}</p>
                    <span className="inline-block mt-3 text-[0.84rem] font-semibold text-primary-300">{t("news.readMore")}</span>
                  </div>
                </article>
              ))}
            </div>
          )}

          {!isDetail && !loading && cards.length > 0 && filteredCards.length === 0 && (
            <div className="border border-dashed border-border-hi p-8 text-center text-sm text-txt-3">
              {t("news.noResults")}
            </div>
          )}

          {isDetail && !loading && !selectedPost && (
            <div className="border border-dashed border-border-hi p-8 text-center text-sm text-txt-3">
              {t("news.notFound")} <Link className="text-primary-300 underline" to="/news">{t("news.backToList")}</Link>
            </div>
          )}

          {isDetail && loading && (
            <article className="w-full border border-border-hi bg-ink-200 p-[1.1rem] animate-pulse">
              <div className="h-4 w-44 bg-ink-300" />
              <div className="mt-3 h-8 w-[65%] bg-ink-300" />
              <div className="mt-3 h-5 w-[40%] bg-ink-300" />
              <div className="mt-5 space-y-2">
                <div className="h-4 w-full bg-ink-300" />
                <div className="h-4 w-[94%] bg-ink-300" />
                <div className="h-4 w-[88%] bg-ink-300" />
              </div>
            </article>
          )}

          {isDetail && !loading && selectedPost && (
            <article className="w-full border border-border-hi bg-ink-200 p-[1.1rem] animate-fade-in-up">
              <div className="flex items-center gap-2">
                <span className={TAG_CLASS}>{typeLabel[selectedPost.type]}</span>
                <span className="text-txt-4 text-xs">{formatPostDate(selectedPost.publishedAt ?? selectedPost.createdAt)}</span>
              </div>
              <h2 className="text-2xl font-display font-bold text-txt-1 mt-3">{selectedPost.title}</h2>
              <p className="text-sm text-txt-3 mt-2">{selectedPost.summary}</p>
              <div
                className="news-markdown-preview mt-5"
                dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(selectedPost.contentMarkdown) }}
              />
            </article>
          )}
        </div>
      </div>
    </>
  );
}
