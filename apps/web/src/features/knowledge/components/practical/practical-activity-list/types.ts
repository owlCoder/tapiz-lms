import type { PracticalActivitySummaryDto } from "../../../models/PracticalActivity";

export interface PracticalActivityListProps {
  subjectId: number;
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
  onEdit: () => void;
  onDelete: () => void;
}
