import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Navbar } from "../../features/landing/components";
import { NewsCard, NewsDetail, NewsListSkeleton, NewsStateMessage } from "../../features/news/components";
import type { NewsPost, NewsPostType } from "../../features/news/models";
import { newsService } from "@tapizlabs/sdk/news";
import { NEWS_LOCALE_MAP, extractFirstImage } from "../../features/news/utils";
import { useNamespace } from "../../i18n/useNamespace";
import { FileText, Search as SearchIcon } from "@tapizlabs/ui";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { PoweredBy } from "../../shared/components/ui/PoweredBy";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { matchesQuery } from "../../utils/search";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";
import "../../features/landing/styles/effects.css";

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
  const selectedImage = selectedPost ? extractFirstImage(selectedPost.contentMarkdown) : undefined;
  const seoImage = selectedImage && /^(https?:\/\/|\/)/i.test(selectedImage) ? selectedImage : undefined;
  const absoluteSeoImage = seoImage?.startsWith("/") ? `https://tapizlms.vercel.app${seoImage}` : seoImage;

  const formatPostDate = (value: string) =>
    new Date(value).toLocaleDateString(locale, {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });

  return (
    <>
      <SEOHead
        title={selectedPost?.title ?? t("news.metaTitle")}
        description={selectedPost?.summary ?? t("news.metaDescription")}
        canonical={canonical}
        type={selectedPost ? "article" : "website"}
        ogImage={seoImage}
        imageAlt={selectedPost?.title}
        publishedTime={selectedPost?.publishedAt ?? selectedPost?.createdAt}
        modifiedTime={selectedPost?.updatedAt}
        structuredData={selectedPost ? {
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: selectedPost.title,
          description: selectedPost.summary,
          datePublished: selectedPost.publishedAt ?? selectedPost.createdAt,
          dateModified: selectedPost.updatedAt,
          mainEntityOfPage: `https://tapizlms.vercel.app${canonical}`,
          image: [absoluteSeoImage ?? "https://tapizlms.vercel.app/og-image.png"],
          publisher: {
            "@type": "Organization",
            name: "Stative Software Solutions",
            logo: { "@type": "ImageObject", url: "https://tapizlms.vercel.app/icon.svg" },
          },
        } : undefined}
      />
      <div className="min-h-screen bg-ink-100">
        <Navbar />
        <div className="mx-auto max-w-400 px-4 py-10 pt-24 md:px-6">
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
            <article className="rounded-lg w-full border border-border-hi bg-ink-200">
              <PageLoadingState />
            </article>
          )}

          {isDetail && !loading && selectedPost && (
            <NewsDetail
              post={selectedPost}
              typeLabel={typeLabel[selectedPost.type]}
              formatPostDate={formatPostDate}
            />
          )}
          <footer className="mt-10 flex justify-center text-xs text-txt-2">
            <PoweredBy />
          </footer>
        </div>
      </div>
    </>
  );
}
