import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { SubjectCard } from "./SubjectCard";
import type { SortableSubjectCardProps } from "./SubjectListPanel.types";

export function SortableSubjectCard({
  subject,
  isSelected,
  onSelect,
  onEdit,
  onDeactivate,
  onToggleSelfEnrollment,
  onHover,
}: SortableSubjectCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: subject.id });

  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}>
      <SubjectCard
        subject={subject}
        isSelected={isSelected}
        isDragging={isDragging}
        dragHandleProps={{ ...attributes, ...listeners }}
        onSelect={onSelect}
        onEdit={onEdit}
        onDeactivate={onDeactivate}
        onToggleSelfEnrollment={onToggleSelfEnrollment}
        onMouseEnter={onHover}
      />
    </div>
  );
}
