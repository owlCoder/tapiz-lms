import { Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { NewsPost } from "../../models";

interface NewsPostCardProps {
  post: NewsPost;
  onEdit: (post: NewsPost) => void;
  onTogglePublish: (id: number, next: boolean) => void;
  onDelete: (id: number) => void;
  t: (key: string) => string;
}

export function NewsPostCard({ post, onEdit, onTogglePublish, onDelete, t }: NewsPostCardProps) {
  return (
    <article className="tapiz-card space-y-2 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <div className="text-sm font-semibold text-txt-1 [overflow-wrap:anywhere]">{post.title}</div>
          <div className="text-xs text-txt-4">{new Date(post.createdAt).toLocaleString()}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
      <p className="text-xs text-txt-3 [overflow-wrap:anywhere]">{post.summary}</p>
    </article>
  );
}

