import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import type { Subject } from "../../../shared/models/Subject";

interface InitialSubjectOptions {
  subjects: Subject[];
  /** Every row of the list, in order. */
  visible: Subject[];
  selectedId: number | null;
  onSelect: (subject: Subject) => void;
  onLinked: (subject: Subject) => void;
}

/**
 * Keeps a subject open: the one named in the address (the search dialog links to it), otherwise
 * the first of the list on screens that show the list and the subject side by side.
 */
export function useInitialSubject({ subjects, visible, selectedId, onSelect, onLinked }: InitialSubjectOptions) {
  const [searchParams] = useSearchParams();
  const linkedId = Number(searchParams.get("subject"));
  const linked = subjects.find((subject) => subject.id === linkedId);
  const applied = useRef<number | null>(null);
  const visibleKey = visible.map((subject) => subject.id).join(",");

  useEffect(() => {
    if (linked && applied.current !== linked.id) {
      applied.current = linked.id;
      onLinked(linked);
      return;
    }
    const open = visible.some((subject) => subject.id === selectedId);
    // The linked one comes first: React may run this again before its choice has been applied.
    const fallback = visible.find((subject) => subject.id === linkedId) ?? visible[0];
    if (!open && fallback && window.matchMedia("(min-width: 64rem)").matches) onSelect(fallback);
    // The callbacks are new on every render; only a change of the lists or the choice matters.
  }, [linked?.id, visibleKey, selectedId]); // eslint-disable-line react-hooks/exhaustive-deps
}
