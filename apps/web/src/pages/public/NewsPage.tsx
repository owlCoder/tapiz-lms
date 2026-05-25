import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Navbar } from "../../features/landing/components";
import { NewsCard, NewsDetail, NewsListSkeleton, NewsStateMessage } from "../../features/news/components";
import type { NewsPost, NewsPostType } from "../../features/news/models/NewsPost";
import { newsService } from "../../features/news/services/newsService";
import { NEWS_LOCALE_MAP, extractFirstImage } from "../../features/news/utils/publicNews";
import { useNamespace } from "../../i18n/useNamespace";
import { FileText, Search as SearchIcon } from "../../shared/components/icons";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { matchesQuery } from "../../utils/search";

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

  const cards = useMemo(
    () =>
      posts.map((post) => ({
        ...post,
        previewImage: extractFirstImage(post.contentMarkdown),
      })),
    [posts]
  );

  const selectedPost = useMemo(() => {
    if (!postId) return null;
    return posts.find((post) => String(post.id) === postId) ?? null;
  }, [posts, postId]);

  const typeLabel: Record<NewsPostType, string> = useMemo(
    () => ({
      maintenance: t("news.types.maintenance"),
      news: t("news.types.news"),
      info: t("news.types.info"),
    }),
    [t]
  );

  const isDetail = Boolean(postId);
  const canonical = isDetail ? `/news/${postId}` : "/news";
  const locale = NEWS_LOCALE_MAP[i18n.language] ?? "sr-Latn-RS";
  const filteredCards = useMemo(() => {
    const value = query.trim();
    if (!value) return cards;
    return cards.filter((post) =>
      matchesQuery(value, post.title, post.summary, typeLabel[post.type], post.contentMarkdown)
    );
  }, [cards, query, typeLabel]);
  const isSingle = !isDetail && filteredCards.length === 1;

  const formatPostDate = (value: string) =>
    new Date(value).toLocaleDateString(locale, {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });

  return (
    <>
      <SEOHead title={t("news.metaTitle")} description={t("news.metaDescription")} canonical={canonical} />
      <div className="min-h-screen bg-ink-100">
        <Navbar />
        <div className="mx-auto max-w-[1600px] px-4 py-10 pt-24 md:px-6">
          <PageHeader
            icon={<FileText size={18} />}
            title={t("news.title")}
            subtitle={t("news.label")}
            className="mb-3"
          />
          {!isDetail && <p className="mb-8 mt-2 text-sm text-txt-3">{t("news.listIntro")}</p>}

          {!isDetail && (
            <div className="relative mb-5 max-w-xl">
              <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-txt-4" />
              <input
                className="input-field pl-9"
                placeholder={t("news.searchPlaceholder")}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          )}

          {loading && !isDetail && <NewsListSkeleton />}

          {!loading && cards.length === 0 && !isDetail && <NewsStateMessage message={t("news.empty")} />}

          {!isDetail && !loading && filteredCards.length > 0 && (
            <div className={isSingle ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3"}>
              {filteredCards.map((post) => (
                <NewsCard
                  key={post.id}
                  post={post}
                  isSingle={isSingle}
                  typeLabel={typeLabel[post.type]}
                  readMoreLabel={t("news.readMore")}
                  formatPostDate={formatPostDate}
                  onOpen={(id) => navigate(`/news/${id}`)}
                />
              ))}
            </div>
          )}

          {!isDetail && !loading && cards.length > 0 && filteredCards.length === 0 && (
            <NewsStateMessage message={t("news.noResults")} />
          )}

          {isDetail && !loading && !selectedPost && (
            <NewsStateMessage
              message={t("news.notFound")}
              actionHref="/news"
              actionLabel={t("news.backToList")}
            />
          )}

          {isDetail && loading && (
            <article className="w-full animate-pulse border border-border-hi bg-ink-200 p-[1.1rem]">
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
            <NewsDetail
              post={selectedPost}
              typeLabel={typeLabel[selectedPost.type]}
              formatPostDate={formatPostDate}
            />
          )}
        </div>
      </div>
    </>
  );
}
