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

const FREE_PLAN_SUBJECT_LIMIT = 2;

export function SubjectListPanel({
  subjects, inactiveSubjects, tab, selectedSubjectId,
  onSelect, onEdit, onDeactivate, onActivate, onToggleSelfEnrollment, onHover, onReorder,
  isFreePlan = false, onUpgrade,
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
              {orderedSubjects.map((s, idx) => {
                if (isFreePlan && idx >= FREE_PLAN_SUBJECT_LIMIT) return null;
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
              {isFreePlan && orderedSubjects.length > FREE_PLAN_SUBJECT_LIMIT && (
                <button
                  onClick={onUpgrade}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-dashed border-border hover:border-primary-400 transition-colors group"
                  style={{ background: "color-mix(in srgb, var(--color-primary-300) 4%, var(--color-ink-200))" }}
                >
                  <div className="flex items-center justify-center w-7 h-7 shrink-0" style={{ background: "color-mix(in srgb, var(--color-primary-300) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--color-primary-300) 30%, transparent)" }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary-300)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </div>
                  <div className="flex-1 text-left">
                    <div className="text-xs font-semibold text-primary-400 transition-colors group-hover:text-primary-300">
                      {t("list.hiddenSubjects", { count: orderedSubjects.length - FREE_PLAN_SUBJECT_LIMIT })}
                    </div>
                    <div className="text-2xs text-txt-4 mt-0.5">{t("list.upgradeForAccess")}</div>
                  </div>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary-400)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                    <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                  </svg>
                </button>
              )}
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
