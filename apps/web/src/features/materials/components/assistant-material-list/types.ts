import type { MaterialSummaryDto } from "../../models/MaterialSummaryDto";

export interface AssistantMaterialListProps {
  subjectId: number;
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
}

export interface MaterialRowProps {
  material: MaterialSummaryDto;
  isEditing: boolean;
  isFirst: boolean;
  isLast: boolean;
  subjectId: number;
  invalidateKey: readonly unknown[];
  folderSuggestions: string[];
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export interface FolderGroupProps {
  folder: string;
  materials: MaterialSummaryDto[];
  subjectId: number;
  invalidateKey: readonly unknown[];
  folderSuggestions: string[];
  editingId: number | null;
  onStartEdit: (id: number) => void;
  onCancelEdit: () => void;
  onDelete: (id: number) => void;
  onReorder: (folder: string, orderedIds: number[]) => void;
}
