import type { PostSummaryDto } from "../../models/PostSummaryDto";

export interface PostCardProps {
  post: PostSummaryDto;
  isAssistant: boolean;
  onView: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onTogglePublish?: () => void;
}

