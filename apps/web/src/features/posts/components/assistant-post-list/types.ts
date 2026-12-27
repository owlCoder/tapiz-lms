import type { PostSummaryDto } from "../../models/PostSummaryDto";

export interface AssistantPostDetailProps {
  post: PostSummaryDto;
  opening: boolean;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePublish: () => void;
  onTogglePin: () => void;
}
