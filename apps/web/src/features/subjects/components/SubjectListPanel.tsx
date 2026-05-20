import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
  DragEndEvent, DragStartEvent, DragOverlay,
} from "@dnd-kit/core";
import {
  SortableContext, useSortable, verticalListSortingStrategy, arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Subject } from "../../../shared/models/Subject";
import { SubjectCard } from "./SubjectCard";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { Info } from "../../../shared/components/icons";

type SubjectTab = "aktivni" | "neaktivni";

interface Props {
  subjects: Subject[];
  inactiveSubjects: Subject[];
  tab: SubjectTab;
  selectedSubjectId: number | null;
  onTabChange: (t: SubjectTab) => void;
  onSelect: (s: Subject) => void;
  onEdit?: (s: Subject) => void;
  onDeactivate?: (s: Subject) => void;
  onActivate?: (s: Subject) => void;
  onToggleSelfEnrollment?: (s: Subject, enabled: boolean) => void;
  onHover: (id: number) => void;
  onReorder?: (orderedIds: number[]) => void;
}

function SortableSubjectCard({ subject, isSelected, onSelect, onEdit, onDeactivate, onToggleSelfEnrollment, onHover }: {
  subject: Subject; isSelected: boolean;
  onSelect: () => void; onEdit?: () => void; onDeactivate?: () => void;
  onToggleSelfEnrollment?: (enabled: boolean) => void; onHover: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: subject.id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}>
      <SubjectCard
        subject={subject} isSelected={isSelected} isDragging={isDragging}
        dragHandleProps={{ ...attributes, ...listeners }}
        onSelect={onSelect} onEdit={onEdit} onDeactivate={onDeactivate}
        onToggleSelfEnrollment={onToggleSelfEnrollment} onMouseEnter={onHover}
      />
    </div>
  );
}

export function SubjectListPanel({
  subjects, inactiveSubjects, tab, selectedSubjectId,
  onTabChange, onSelect, onEdit, onDeactivate, onActivate, onToggleSelfEnrollment, onHover, onReorder,
}: Props) {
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
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {(["aktivni", "neaktivni"] as SubjectTab[]).map((tab2) => (
          <button key={tab2} onClick={() => onTabChange(tab2)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${tab === tab2 ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${tab2 === "aktivni" ? "bg-green-400" : "bg-gray-400"}`} />
              {tab2 === "aktivni" ? t("tabs.active") : t("tabs.inactive")}
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${tab === tab2 ? "bg-primary-100 text-primary-700" : "bg-gray-200 text-gray-500"}`}>
                {tab2 === "aktivni" ? subjects.length : inactiveSubjects.length}
              </span>
            </span>
          </button>
        ))}
      </div>

      {tab === "aktivni" ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <SortableContext items={localOrder} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {orderedSubjects.length === 0 && <EmptyState message={t("list.emptyActive")} icon={<Info size={28} className="text-gray-700" />} />}
              {orderedSubjects.map((s) => (
                <SortableSubjectCard key={s.id} subject={s} isSelected={selectedSubjectId === s.id}
                  onSelect={() => onSelect(s)}
                  onEdit={onEdit ? () => onEdit(s) : undefined}
                  onDeactivate={onDeactivate ? () => onDeactivate(s) : undefined}
                  onToggleSelfEnrollment={onToggleSelfEnrollment ? (enabled) => onToggleSelfEnrollment(s, enabled) : undefined}
                  onHover={() => onHover(s.id)}
                />
              ))}
            </div>
          </SortableContext>
          <DragOverlay>
            {activeDragSubject ? <SubjectCard subject={activeDragSubject} isSelected={false} isDragging onSelect={() => {}} /> : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <div className="space-y-2">
          {inactiveSubjects.length === 0 && <EmptyState message={t("list.emptyInactive")} icon={<Info size={28} className="text-gray-700" />} />}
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
