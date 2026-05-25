import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";
import type { NewsPost } from "../../models/NewsPost";

interface NewsPostCardProps {
  post: NewsPost;
  onEdit: (post: NewsPost) => void;
  onTogglePublish: (id: number, next: boolean) => void;
  onDelete: (id: number) => void;
  t: (key: string) => string;
}

export function NewsPostCard({ post, onEdit, onTogglePublish, onDelete, t }: NewsPostCardProps) {
  return (
    <article className="border border-border bg-ink-200 p-4 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-txt-1">{post.title}</div>
          <div className="text-xs text-txt-4">{new Date(post.createdAt).toLocaleString()}</div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="xs" variant="secondary" icon={<Icon.Edit size={12} />} onClick={() => onEdit(post)}>
            {t("news.edit")}
          </Button>
          <Button
            size="xs"
            variant={post.published ? "outline-secondary" : "success"}
            icon={post.published ? <Icon.EyeOff size={12} /> : <Icon.Eye size={12} />}
            onClick={() => onTogglePublish(post.id, !post.published)}
          >
            {post.published ? t("news.unpublish") : t("news.publish")}
          </Button>
          <Button size="xs" variant="danger" icon={<Icon.Trash size={12} />} onClick={() => onDelete(post.id)}>
            {t("news.delete")}
          </Button>
        </div>
      </div>
      <p className="text-xs text-txt-3">{post.summary}</p>
    </article>
  );
}
