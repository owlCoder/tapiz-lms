import type { PracticalActivitySummaryDto } from "../../../models/PracticalActivity";

export interface PracticalActivityListProps {
  subjectId: number;
  /** Deep-link target (e.g. from the grading queue): auto-opens this activity's detail/submissions view on mount. */
  initialActivityId?: number | null;
}

export interface ActivityFormState {
  title: string;
  activityType: string;
  description: string;
  visibleFrom: string;
  uploadsOpenAt: string;
  uploadsCloseAt: string;
  maxFileSizeMb: string;
  allowedMimeTypes: string[];
}

export type ActivityFormMode = "create" | "edit";

export interface PracticalActivityRowProps {
  activity: PracticalActivitySummaryDto;
  index: number;
  isEditLoading: boolean;
  onOpen: () => void;
  onGrade: () => void;
  onEdit: () => void;
  onDelete: () => void;
}
