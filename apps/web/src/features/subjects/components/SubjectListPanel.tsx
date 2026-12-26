import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
  DragEndEvent, DragStartEvent, DragOverlay,
} from "@dnd-kit/core";
import {
  SortableContext, verticalListSortingStrategy, arrayMove,
} from "@dnd-kit/sortable";
import { Subject } from "../../../shared/models/Subject";
import { SubjectCard } from "./SubjectCard";
import { EmptyState } from "@tapizlabs/ui";
import { Book } from "@tapizlabs/ui";
import { SortableSubjectCard } from "./SortableSubjectCard";
import type { SubjectListPanelProps } from "./SubjectListPanel.types";


export function SubjectListPanel({
  subjects, inactiveSubjects, tab, selectedSubjectId,
  onSelect, onEdit, onDeactivate, onActivate, onToggleSelfEnrollment, onHover, onReorder,
  
}: SubjectListPanelProps) {
  const { t } = useTranslation("subjects");
  const [localOrder, setLocalOrder] = useState<number[]>(() => subjects.map((s) => s.id));
  const [activeId, setActiveId] = useState<number | null>(null);

  // Sync localOrder when subjects list changes
  const subjectsKey = subjects.map((s) => s.id).join(",");
  const [prevKey, setPrevKey] = useState(subjectsKey);
  if (subjectsKey !== prevKey) {
    setPrevKey(subjectsKey);
    setLocalOrder(subjects.map((s) => s.id));
  }

  const orderedSubjects = localOrder
    .map((id) => subjects.find((s) => s.id === id))
    .filter((s): s is Subject => s !== undefined);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleDragStart = useCallback((e: DragStartEvent) => setActiveId(e.active.id as number), []);

  const handleDragEnd = useCallback((e: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setLocalOrder((prev) => {
      const oldIdx = prev.indexOf(active.id as number);
      const newIdx = prev.indexOf(over.id as number);
      const next = arrayMove(prev, oldIdx, newIdx);
      onReorder?.(next);
      return next;
    });
  }, [onReorder]);

  const activeDragSubject = activeId != null ? subjects.find((s) => s.id === activeId) : null;

  return (
    <div className="space-y-3">
      {tab === "aktivni" ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <SortableContext items={localOrder} strategy={verticalListSortingStrategy}>
            <div className="tapiz-stagger space-y-2">
              {orderedSubjects.length === 0 && <EmptyState glyph="knowledge" message={t("list.emptyActive")} icon={<Book size={24} />} />}
              {orderedSubjects.map((s) => {
                return (
                  <SortableSubjectCard key={s.id} subject={s} isSelected={selectedSubjectId === s.id}
                    onSelect={() => onSelect(s)}
                    onEdit={onEdit ? () => onEdit(s) : undefined}
                    onDeactivate={onDeactivate ? () => onDeactivate(s) : undefined}
                    onToggleSelfEnrollment={onToggleSelfEnrollment ? (enabled) => onToggleSelfEnrollment(s, enabled) : undefined}
                    onHover={() => onHover(s.id)}
                  />
                );
              })}
            </div>
          </SortableContext>
          <DragOverlay>
            {activeDragSubject ? <SubjectCard subject={activeDragSubject} isSelected={false} isDragging onSelect={() => {}} /> : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <div className="tapiz-stagger space-y-2">
          {inactiveSubjects.length === 0 && <EmptyState glyph="knowledge" message={t("list.emptyInactive")} icon={<Book size={24} />} />}
          {inactiveSubjects.map((s) => (
            <SubjectCard key={s.id} subject={s} isSelected={selectedSubjectId === s.id}
              onSelect={() => onSelect(s)}
              onActivate={onActivate ? () => onActivate(s) : undefined}
              onMouseEnter={() => onHover(s.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
