import { useEffect, useMemo, useState } from "react";
import type { AxiosError } from "axios";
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
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(false);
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

  const load = async () => {
    setLoading(true);
    try {
      setPosts(await newsService.listAll());
    } catch (error) {
      showToast(toMessage(error) ?? t("news.toastLoadError"), false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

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
      await load();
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
      await load();
    } catch (error) {
      showToast(toMessage(error) ?? t("news.toastPublishError"), false);
    }
  };

  const removePost = async (id: number) => {
    try {
      await newsService.remove(id);
      showToast(t("news.toastDeleted"), true);
      if (editingId === id) closeComposer();
      await load();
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
            <div className="border border-border bg-ink-200 p-4 mb-5 space-y-3 animate-fade-in-up">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-txt-1">
                <Icon.Edit size={14} />
                {editingId ? t("news.editPost") : t("news.newPost")}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input className="input-field" placeholder={t("news.titlePlaceholder")} value={title} onChange={(e) => setTitle(e.target.value)} />
                <select className="input-field" value={type} onChange={(e) => setType(e.target.value as NewsPostType)}>
                  {typeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <input className="input-field" placeholder={t("news.summaryPlaceholder")} value={summary} onChange={(e) => setSummary(e.target.value)} />
              <textarea
                className="input-field min-h-48 news-markdown-input"
                placeholder={t("news.contentPlaceholder")}
                value={contentMarkdown}
                onChange={(e) => setContentMarkdown(e.target.value)}
              />
              {formError && (
                <div className="border border-warn/40 bg-warn/10 px-3 py-2 text-xs text-warn">
                  {formError}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <label className={`btn-secondary inline-flex items-center gap-2 px-3 py-1.5 text-sm ${imageBusy ? "opacity-70 pointer-events-none" : "cursor-pointer"}`}>
                  <Icon.Image size={14} />
                  <span>{imageBusy ? t("news.compressing") : t("news.addImage")}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void onAddImage(f);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
              </div>
              <div className="news-markdown-preview" dangerouslySetInnerHTML={{ __html: previewHtml }} />
              <div className="flex gap-2 justify-end mt-3">
                <Button variant="secondary" size="xs" icon={<Icon.X size={12} />} onClick={closeComposer}>
                  {t("news.cancel")}
                </Button>
                <Button variant="primary" size="xs" icon={<Icon.Check size={12} />} onClick={() => void submitPost()} disabled={saving}>
                  {saving ? t("news.saving") : editingId ? t("news.updatePost") : t("news.create")}
                </Button>
              </div>
            </div>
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
            {!loading && filteredPosts.map((post) => (
              <article key={post.id} className="border border-border bg-ink-200 p-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-txt-1">{post.title}</div>
                    <div className="text-xs text-txt-4">{new Date(post.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="xs" variant="secondary" icon={<Icon.Edit size={12} />} onClick={() => openEdit(post)}>
                      {t("news.edit")}
                    </Button>
                    <Button
                      size="xs"
                      variant={post.published ? "outline-secondary" : "success"}
                      icon={post.published ? <Icon.EyeOff size={12} /> : <Icon.Eye size={12} />}
                      onClick={() => void togglePublish(post.id, !post.published)}
                    >
                      {post.published ? t("news.unpublish") : t("news.publish")}
                    </Button>
                    <Button size="xs" variant="danger" icon={<Icon.Trash size={12} />} onClick={() => void removePost(post.id)}>
                      {t("news.delete")}
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-txt-3">{post.summary}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
