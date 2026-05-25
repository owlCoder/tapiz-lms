import { useEffect, useMemo, useState } from "react";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import * as Icon from "../../shared/components/icons";
import { newsService } from "../../features/news/services/newsService";
import type { NewsPost, NewsPostType } from "../../features/news/models/NewsPost";
import { renderMarkdownToHtml } from "../../features/news/utils/markdown";
import { compressImageToDataUrl } from "../../features/news/utils/imageCompression";

const TYPE_OPTIONS: Array<{ value: NewsPostType; label: string }> = [
  { value: "maintenance", label: "Održavanje" },
  { value: "news", label: "Vest" },
  { value: "info", label: "Informacija" },
];

export default function AdminNewsPage() {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [contentMarkdown, setContentMarkdown] = useState("");
  const [type, setType] = useState<NewsPostType>("news");
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageDataById, setImageDataById] = useState<Record<string, string>>({});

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
      <div className="px-2 py-6 space-y-6">
        <PageHeader
          title="News management"
          subtitle="Kreiraj i objavi vesti za javnu /news stranicu."
          icon={<Icon.FileText size={20} />}
        />

        <section className="border border-border bg-ink-200 p-4 space-y-3">
          <h2 className="text-sm font-semibold text-txt-1">Nova objava</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input className="input-field" placeholder="Naslov" value={title} onChange={(e) => setTitle(e.target.value)} />
            <select className="input-field" value={type} onChange={(e) => setType(e.target.value as NewsPostType)}>
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <input className="input-field" placeholder="Kratak opis" value={summary} onChange={(e) => setSummary(e.target.value)} />
          <textarea
            className="input-field min-h-48 news-markdown-input"
            placeholder="Markdown sadržaj objave..."
            value={contentMarkdown}
            onChange={(e) => setContentMarkdown(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className={`btn-secondary px-3 py-1.5 text-sm ${imageBusy ? "opacity-70 pointer-events-none" : "cursor-pointer"}`}>
              {imageBusy ? "Kompresujem..." : "Dodaj sliku"}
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
              {saving ? "Čuvam..." : "Sačuvaj nacrt"}
            </Button>
          </div>
          <div className="news-markdown-preview" dangerouslySetInnerHTML={{ __html: previewHtml }} />
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-txt-1">Objave</h2>
          {loading && <div className="text-sm text-txt-3">Učitavanje...</div>}
          {!loading && posts.length === 0 && (
            <div className="border border-dashed border-border-hi p-6 text-sm text-txt-3 text-center">
              Nema objava.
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
                    onClick={() => void togglePublish(post.id, !post.published)}
                  >
                    {post.published ? "Skloni sa news" : "Objavi"}
                  </Button>
                  <Button size="xs" variant="danger" icon={<Icon.Trash size={12} />} onClick={() => void removePost(post.id)}>
                    Obriši
                  </Button>
                </div>
              </div>
              <p className="text-xs text-txt-3">{post.summary}</p>
            </article>
          ))}
        </section>
      </div>
    </Layout>
  );
}
