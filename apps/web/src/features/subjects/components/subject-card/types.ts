import type { MouseEventHandler, TouchEventHandler } from "react";
import type { Subject } from "../../../../shared/models/Subject";

export interface DragHandleProps {
  onMouseDown?: MouseEventHandler;
  onTouchStart?: TouchEventHandler;
  [key: string]: unknown;
}

export interface SubjectCardProps {
  subject: Subject;
  isSelected: boolean;
  dragHandleProps?: DragHandleProps;
  isDragging?: boolean;
  onSelect: () => void;
  onEdit?: () => void;
  onDeactivate?: () => void;
  onActivate?: () => void;
  onToggleSelfEnrollment?: (enabled: boolean) => void;
  onMouseEnter?: () => void;
}

export interface SubjectCardDragHandleProps {
  dragHandleProps: DragHandleProps;
}

export interface SubjectCardInfoProps {
  subject: Subject;
}

export interface SubjectCardActionsProps {
  subject: Subject;
  onEdit?: () => void;
  onDeactivate?: () => void;
  onActivate?: () => void;
  onToggleSelfEnrollment?: (enabled: boolean) => void;
}

export interface SubjectActionButtonProps {
  tooltip: string;
  hoverClass: string;
  onClick: () => void;
  children: React.ReactNode;
}
