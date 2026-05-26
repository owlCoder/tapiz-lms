import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import type { PostSummaryDto } from "../../models/PostSummaryDto";

interface PostCardFooterProps {
  post: PostSummaryDto;
  isAssistant: boolean;
  onView: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onTogglePublish?: () => void;
}

export function PostCardFooter({
  post,
  isAssistant,
  onView,
  onEdit,
  onDelete,
  onTogglePublish,
}: PostCardFooterProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex items-center justify-between border-t border-[var(--color-border)] px-4 py-2">
      <Button variant="ghost" size="xs" iconRight={<Icon.ChevronRight size={11} />} onClick={onView}>
        {t("posts.readMore")}
      </Button>

      {isAssistant && (
        <div className="flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
          <Button variant="secondary" size="xs" icon={<Icon.Edit size={11} />} onClick={onEdit}>
            {t("posts.edit")}
          </Button>
          <Button
            variant={post.isPublished ? "outline-secondary" : "success"}
            size="xs"
            icon={post.isPublished ? <Icon.EyeOff size={11} /> : <Icon.Eye size={11} />}
            onClick={onTogglePublish}
          >
            {post.isPublished ? t("posts.makeDraft") : t("posts.publish")}
          </Button>
          <Button variant="danger" size="xs" icon={<Icon.Trash size={11} />} onClick={onDelete} />
        </div>
      )}
    </div>
  );
}

