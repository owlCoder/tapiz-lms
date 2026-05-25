import { useMemo, useState } from "react";
import type { AxiosError } from "axios";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import * as Icon from "../../shared/components/icons";
import { useNamespace } from "../../i18n/useNamespace";
import { newsService } from "../../features/news/services/newsService";
import type { NewsPost, NewsPostType } from "../../features/news/models/NewsPost";
import { renderMarkdownToHtml } from "../../features/news/utils/markdown";
import { compressImageToDataUrl } from "../../features/news/utils/imageCompression";
import { useToast } from "../../shared/hooks/useToast";
import { matchesQuery } from "../../utils/search";
import { NewsComposer, NewsPostCard } from "../../features/news/components/admin";

const DATA_IMAGE_REGEX = /(data:image\/[a-z0-9.+-]+;base64,[^)\s]+)/gi;

function toMessage(error: unknown): string | null {
  const ax = error as AxiosError<{ message?: string }>;
  return ax?.response?.data?.message ?? null;
}

function prepareEditorMarkdown(markdown: string) {
  const imageDataById: Record<string, string> = {};
  const contentMarkdown = markdown.replace(DATA_IMAGE_REGEX, (dataUrl) => {
    const imageId = `existing-${Object.keys(imageDataById).length + 1}`;
    imageDataById[imageId] = dataUrl;
    return `image://${imageId}`;
  });
  return { contentMarkdown, imageDataById };
}

export default function AdminNewsPage() {
  const { t } = useNamespace("admin");
  const { showToast } = useToast();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [contentMarkdown, setContentMarkdown] = useState("");
  const [type, setType] = useState<NewsPostType>("news");
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageDataById, setImageDataById] = useState<Record<string, string>>({});
  const [showComposer, setShowComposer] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const typeOptions: Array<{ value: NewsPostType; label: string }> = useMemo(() => ([
    { value: "maintenance", label: t("news.types.maintenance") },
    { value: "news", label: t("news.types.news") },
    { value: "info", label: t("news.types.info") },
  ]), [t]);

  const contentForSubmit = useMemo(() => {
    return contentMarkdown.replace(/\(image:\/\/([a-z0-9-]+)\)/gi, (match, imageId: string) => {
      const dataUrl = imageDataById[imageId];
      return dataUrl ? `(${dataUrl})` : match;
    });
  }, [contentMarkdown, imageDataById]);

  const previewHtml = useMemo(() => renderMarkdownToHtml(contentForSubmit), [contentForSubmit]);
  const {
    data: posts = [],
    isLoading: loading,
    refetch: refetchPosts,
  } = useQuery<NewsPost[]>({
    queryKey: ["admin", "news-posts"],
    queryFn: async () => {
      try {
        return await newsService.listAll();
      } catch (error) {
        showToast(toMessage(error) ?? t("news.toastLoadError"), false);
        throw error;
      }
    },
  });
  const filteredPosts = useMemo(() => {
    const value = query.trim();
    if (!value) return posts;
    return posts.filter((post) =>
      matchesQuery(value, post.title, post.summary, post.contentMarkdown, t(`news.types.${post.type}`))
    );
  }, [posts, query, t]);

  const resetForm = () => {
    setTitle("");
    setSummary("");
    setContentMarkdown("");
    setImageDataById({});
    setType("news");
    setEditingId(null);
    setFormError(null);
  };

  const openCreate = () => {
    resetForm();
    setShowComposer(true);
  };

  const openEdit = (post: NewsPost) => {
    const prepared = prepareEditorMarkdown(post.contentMarkdown);
    setEditingId(post.id);
    setTitle(post.title);
    setSummary(post.summary);
    setType(post.type);
    setContentMarkdown(prepared.contentMarkdown);
    setImageDataById(prepared.imageDataById);
    setFormError(null);
    setShowComposer(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeComposer = () => {
    resetForm();
    setShowComposer(false);
  };

  const submitPost = async () => {
    if (!title.trim() || !summary.trim() || !contentMarkdown.trim()) {
      setFormError(t("news.requiredError"));
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        summary: summary.trim(),
        contentMarkdown: contentForSubmit.trim(),
        type,
      };

      if (editingId) {
        await newsService.update(editingId, payload);
        showToast(t("news.toastUpdated"), true);
      } else {
        await newsService.create({ ...payload, published: false });
        showToast(t("news.toastCreated"), true);
      }

      closeComposer();
      await refetchPosts();
    } catch (error) {
      const fallback = editingId ? t("news.toastUpdateError") : t("news.toastCreateError");
      showToast(toMessage(error) ?? fallback, false);
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (id: number, next: boolean) => {
    try {
      await newsService.setPublished(id, next);
      showToast(next ? t("news.toastPublished") : t("news.toastUnpublished"), true);
      await refetchPosts();
    } catch (error) {
      showToast(toMessage(error) ?? t("news.toastPublishError"), false);
    }
  };

  const removePost = async (id: number) => {
    try {
      await newsService.remove(id);
      showToast(t("news.toastDeleted"), true);
      if (editingId === id) closeComposer();
      await refetchPosts();
    } catch (error) {
      showToast(toMessage(error) ?? t("news.toastDeleteError"), false);
    }
  };

  const onAddImage = async (file: File) => {
    setImageBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const imageId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const safeName = file.name.replace(/\.[^.]+$/, "").replace(/\s+/g, "-").toLowerCase() || "image";
      setImageDataById((prev) => ({ ...prev, [imageId]: dataUrl }));
      setContentMarkdown((prev) => `${prev}${prev ? "\n\n" : ""}![${safeName}](image://${imageId})`);
    } finally {
      setImageBusy(false);
    }
  };

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          title={t("news.pageTitle")}
          subtitle={t("news.subtitle")}
          icon={<Icon.FileText size={20} />}
          action={(
            <Button variant="primary" size="md" icon={<Icon.Plus size={14} />} onClick={openCreate}>
              {t("news.openComposer")}
            </Button>
          )}
        />

        <InfoBanner text={t("news.banner")} />

        <section>
          <SectionHeader num="01" title={t("news.sectionKicker")} />

          {showComposer && (
            <NewsComposer
              editingId={editingId}
              title={title}
              summary={summary}
              contentMarkdown={contentMarkdown}
              type={type}
              typeOptions={typeOptions}
              formError={formError}
              imageBusy={imageBusy}
              previewHtml={previewHtml}
              saving={saving}
              onTitleChange={setTitle}
              onSummaryChange={setSummary}
              onContentChange={setContentMarkdown}
              onTypeChange={setType}
              onAddImage={(file) => void onAddImage(file)}
              onCancel={closeComposer}
              onSubmit={() => void submitPost()}
              t={t}
            />
          )}

          <div className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-txt-1">
              <Icon.FileText size={14} />
              {t("news.postsTitle")}
            </h2>
            <div className="relative max-w-xl">
              <Icon.Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-txt-4" />
              <input
                className="input-field pl-9"
                placeholder={t("news.searchPlaceholder")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            {loading && (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="border border-border bg-ink-200 p-4 space-y-3 animate-pulse">
                    <div className="h-5 w-56 bg-ink-300" />
                    <div className="h-4 w-40 bg-ink-300" />
                    <div className="h-4 w-[80%] bg-ink-300" />
                  </div>
                ))}
              </div>
            )}
            {!loading && posts.length === 0 && (
              <div className="border border-dashed border-border-hi p-6 text-sm text-txt-3 text-center">
                {t("news.empty")}
              </div>
            )}
            {!loading && posts.length > 0 && filteredPosts.length === 0 && (
              <div className="border border-dashed border-border-hi p-6 text-sm text-txt-3 text-center">
                {t("news.noResults")}
              </div>
            )}
            {!loading &&
              filteredPosts.map((post) => (
                <NewsPostCard
                  key={post.id}
                  post={post}
                  onEdit={openEdit}
                  onTogglePublish={(id, next) => void togglePublish(id, next)}
                  onDelete={(id) => void removePost(id)}
                  t={t}
                />
              ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
