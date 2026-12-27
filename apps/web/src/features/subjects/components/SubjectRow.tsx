import type { CSSProperties, ReactNode, Ref } from "react";
import type { Subject } from "../../../shared/models/Subject";

export interface SubjectRowProps {
  subject: Subject;
  selected: boolean;
  onSelect: () => void;
  onHover: () => void;
  /** Grip for changing the order; inactive subjects have none. */
  handle?: ReactNode;
  ref?: Ref<HTMLLIElement>;
  style?: CSSProperties;
}

/** One subject of the list: code, name and year. */
export function SubjectRow({ subject, selected, onSelect, onHover, handle, ref, style }: SubjectRowProps) {
  return (
    <li ref={ref} style={style} className={`flex items-center gap-1 border-t border-(--tapiz-card-border) pr-2 ${selected ? "bg-ink-300" : "bg-(--tapiz-card-bg) hover:bg-(--tapiz-bg-soft)"}`}>
      <button type="button" onClick={onSelect} onMouseEnter={onHover} aria-pressed={selected} className="flex min-h-15 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 pl-4 text-left">
        <span className={`grid h-10 min-w-12 shrink-0 place-items-center rounded-[10px] px-1.5 font-mono text-xs font-bold ${selected ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "bg-ink-300 text-txt-1"}`}>
          {subject.code}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-txt-1">{subject.name}</span>
          <span className="block truncate text-xs text-txt-3">{[subject.academicYear, subject.smer].filter(Boolean).join(" · ")}</span>
        </span>
      </button>
      {handle}
    </li>
  );
}
