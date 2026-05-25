import { useEffect, useMemo, useState } from "react";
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

export default function AdminNewsPage() {
  const { t } = useNamespace("admin");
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

  const load = async () => {
    setLoading(true);
    try {
      setPosts(await newsService.listAll());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (!loading && posts.length === 0) setShowComposer(true);
  }, [loading, posts.length]);

  const createPost = async () => {
    if (!title.trim() || !summary.trim() || !contentMarkdown.trim()) return;
    setSaving(true);
    try {
      await newsService.create({
        title: title.trim(),
        summary: summary.trim(),
        contentMarkdown: contentForSubmit.trim(),
        type,
        published: false,
      });
      setTitle("");
      setSummary("");
      setContentMarkdown("");
      setImageDataById({});
      setType("news");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (id: number, next: boolean) => {
    await newsService.setPublished(id, next);
    await load();
  };

  const removePost = async (id: number) => {
    await newsService.remove(id);
    await load();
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
            <Button
              variant="primary"
              size="md"
              icon={showComposer ? <Icon.X size={14} /> : <Icon.Plus size={14} />}
              onClick={() => setShowComposer((prev) => !prev)}
            >
              {showComposer ? t("news.closeComposer") : t("news.openComposer")}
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
                {t("news.newPost")}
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
                <Button icon={<Icon.Plus size={14} />} onClick={() => void createPost()} disabled={saving}>
                  {saving ? t("news.saving") : t("news.saveDraft")}
                </Button>
              </div>
              <div className="news-markdown-preview" dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </div>
          )}

          <div className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-txt-1">
              <Icon.FileText size={14} />
              {t("news.postsTitle")}
            </h2>
            {loading && <div className="text-sm text-txt-3">{t("news.loading")}</div>}
            {!loading && posts.length === 0 && (
              <div className="border border-dashed border-border-hi p-6 text-sm text-txt-3 text-center">
                {t("news.empty")}
              </div>
            )}
            {posts.map((post) => (
              <article key={post.id} className="border border-border bg-ink-200 p-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-txt-1">{post.title}</div>
                    <div className="text-xs text-txt-4">{new Date(post.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="flex items-center gap-2">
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
