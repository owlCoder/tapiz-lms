import { useMemo, useState } from "react";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import * as Icon from "../../shared/components/icons";
import { newsService } from "../../features/news/services/newsService";
import type { NewsPostType } from "../../features/news/models/NewsPost";

const TYPE_OPTIONS: Array<{ value: NewsPostType; label: string }> = [
  { value: "maintenance", label: "Održavanje" },
  { value: "news", label: "Vest" },
  { value: "info", label: "Informacija" },
];

export default function AdminNewsPage() {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [type, setType] = useState<NewsPostType>("news");
  const [refreshTick, setRefreshTick] = useState(0);

  const posts = useMemo(() => newsService.listAll(), [refreshTick]);

  const createPost = () => {
    if (!title.trim() || !summary.trim() || !content.trim()) return;
    newsService.create({
      title,
      summary,
      content,
      type,
      author: "super_admin",
    });
    setTitle("");
    setSummary("");
    setContent("");
    setType("news");
    setRefreshTick((v) => v + 1);
  };

  const togglePublish = (id: string, next: boolean) => {
    newsService.setPublished(id, next);
    setRefreshTick((v) => v + 1);
  };

  const removePost = (id: string) => {
    newsService.remove(id);
    setRefreshTick((v) => v + 1);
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
            <input
              className="input-field"
              placeholder="Naslov"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <select className="input-field" value={type} onChange={(e) => setType(e.target.value as NewsPostType)}>
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <input
            className="input-field"
            placeholder="Kratak opis"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
          <textarea
            className="input-field min-h-40"
            placeholder="Sadržaj objave"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <Button icon={<Icon.Plus size={14} />} onClick={createPost}>Sačuvaj nacrt</Button>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-txt-1">Objave</h2>
          {posts.length === 0 && (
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
                    onClick={() => togglePublish(post.id, !post.published)}
                  >
                    {post.published ? "Skloni sa news" : "Objavi"}
                  </Button>
                  <Button size="xs" variant="danger" icon={<Icon.Trash size={12} />} onClick={() => removePost(post.id)}>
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
