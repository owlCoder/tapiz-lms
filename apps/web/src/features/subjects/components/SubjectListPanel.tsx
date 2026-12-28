import { useState } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Package, Book, Button, ChevronDown, EmptyState, Plus } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Subject } from "../../../shared/models/Subject";
import type { SubjectListPanelProps } from "./SubjectListPanel.types";
import { SortableSubjectRow } from "./SortableSubjectRow";
import { SubjectRow } from "./SubjectRow";

/** The teacher's subjects in the order set by dragging, with the archived ones folded underneath. */
export function SubjectListPanel({ subjects, inactiveSubjects, yearCounts, selectedSubjectId, onSelect, onHover, onCreate, onReorder }: SubjectListPanelProps) {
  const { t } = useNamespace("subjects");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // The dragged order shows at once; the list from the server replaces it when its ids change.
  const [order, setOrder] = useState<number[]>(() => subjects.map((s) => s.id));
  const key = subjects.map((s) => s.id).join(",");
  const [seenKey, setSeenKey] = useState(key);
  if (key !== seenKey) {
    setSeenKey(key);
    setOrder(subjects.map((s) => s.id));
  }
  const archivedSelected = inactiveSubjects.some((s) => s.id === selectedSubjectId);
  const [opened, setOpened] = useState(false);
  const showArchived = opened || archivedSelected;
  const ordered = order.map((id) => subjects.find((s) => s.id === id)).filter((s): s is Subject => s !== undefined);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const next = arrayMove(order, order.indexOf(Number(active.id)), order.indexOf(Number(over.id)));
    setOrder(next);
    onReorder(next);
  };

  const row = (subject: Subject) => ({
    subject,
    yearCount: yearCounts.get(subject.id),
    selected: selectedSubjectId === subject.id,
    onSelect: () => onSelect(subject),
    onHover: () => onHover(subject.id),
  });

  return (
    <section data-help="subjects" className="overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
      {subjects.length === 0 ? (
        <EmptyState
          surface={false}
          size="compact"
          icon={<Book />}
          title={t("list.emptyActive")}
          description={t("list.emptyActiveHint")}
          action={<Button size="sm" variant="primary" icon={<Plus size={15} />} onClick={onCreate}>{t("page.newSubject")}</Button>}
        />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={order} strategy={verticalListSortingStrategy}>
            <ul>{ordered.map((subject) => <SortableSubjectRow key={subject.id} {...row(subject)} />)}</ul>
          </SortableContext>
        </DndContext>
      )}
      {inactiveSubjects.length > 0 && (
        <>
          <button
            type="button"
            aria-expanded={showArchived}
            onClick={() => setOpened((value) => !value)}
            className="flex w-full cursor-pointer items-center gap-2 border-t border-(--tapiz-card-border) px-4 py-3 text-left text-sm font-semibold text-txt-2 hover:bg-(--tapiz-hover)"
          >
            <Package size={16} />
            <span className="flex-1">{t("tabs.inactive")} ({inactiveSubjects.length})</span>
            <ChevronDown size={16} aria-hidden className={showArchived ? "rotate-180" : ""} />
          </button>
          {showArchived && <ul>{inactiveSubjects.map((subject) => <SubjectRow key={subject.id} {...row(subject)} />)}</ul>}
        </>
      )}
    </section>
  );
}
