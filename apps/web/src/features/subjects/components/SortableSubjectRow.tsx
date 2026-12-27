import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useNamespace } from "../../../i18n/useNamespace";
import { SubjectRow, type SubjectRowProps } from "./SubjectRow";

/** A subject row that can be dragged by its grip, with the mouse or the keyboard. */
export function SortableSubjectRow(props: Omit<SubjectRowProps, "handle" | "ref" | "style">) {
  const { t } = useNamespace("subjects");
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.subject.id });

  return (
    <SubjectRow
      {...props}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, position: "relative", zIndex: isDragging ? 1 : undefined }}
      handle={(
        <button type="button" {...attributes} {...listeners} title={t("list.dragTooltip")} aria-label={t("list.dragTooltip")} className="grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-md text-txt-4 hover:text-txt-1">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            {[5, 12, 19].map((y) => [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" />))}
          </svg>
        </button>
      )}
    />
  );
}
