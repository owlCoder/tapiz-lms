import { memo } from "react";
import {
  SubjectCardActions,
  SubjectCardDragHandle,
  SubjectCardInfo,
  type SubjectCardProps,
} from "./subject-card";

export const SubjectCard = memo(function SubjectCard({
  subject,
  isSelected,
  dragHandleProps,
  isDragging,
  onSelect,
  onEdit,
  onDeactivate,
  onActivate,
  onToggleSelfEnrollment,
  onMouseEnter,
}: SubjectCardProps) {
  const highlighted = isSelected || isDragging;

  return (
    <div
      onClick={onSelect}
      onMouseEnter={onMouseEnter}
      className={`cursor-pointer rounded-lg p-2.5 px-3 opacity-100 transition-colors duration-150 ${
        subject.isActive ? "bg-ink-200" : "bg-ink-100 opacity-65"
      } ${
        highlighted
          ? "border-2 border-(--tapiz-selected-border)"
          : "border border-border hover:border-border-hi"
      }`}
    >
      <div className="flex items-center gap-2">
        {dragHandleProps && <SubjectCardDragHandle dragHandleProps={dragHandleProps} />}
        <SubjectCardInfo subject={subject} />
        <SubjectCardActions
          subject={subject}
          onEdit={onEdit}
          onDeactivate={onDeactivate}
          onActivate={onActivate}
          onToggleSelfEnrollment={onToggleSelfEnrollment}
        />
      </div>
    </div>
  );
});
