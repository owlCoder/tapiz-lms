import type { PostDetailDto } from "../../models/PostDetailDto";

export interface PostListProps {
  subjectId: number;
  isAssistant: boolean;
}

export type PostEditorState = PostDetailDto | "new" | null;

