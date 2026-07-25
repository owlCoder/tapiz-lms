import type { PostSummaryDto } from "../../models/PostSummaryDto";

export interface AssistantPostListProps {
  subjectId: number;
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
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
  onTogglePin: () => void;
}
