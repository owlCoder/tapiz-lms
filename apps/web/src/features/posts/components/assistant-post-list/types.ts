import type { PostSummaryDto } from "../../models/PostSummaryDto";

export interface AssistantPostListProps {
  subjectId: number;
}

export interface AssistantPostRowProps {
  post: PostSummaryDto;
  isEditing: boolean;
  subjectId: number;
  invalidateKey: readonly unknown[];
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
  onTogglePublish: () => void;
}
