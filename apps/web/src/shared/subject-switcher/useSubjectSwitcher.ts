import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Subject } from "../models/Subject";
import { offerSubjects, readSwitcher, resolveSubject, subscribeSwitcher, withdrawSubjects } from "./store";

/**
 * Lets a page follow the subject chosen in the top bar. `selectedId` and `onSelect` are the
 * page's own state; the stored course wins when the page's list has it, otherwise the first one.
 */
export function useSubjectSwitcher(subjects: Subject[], selectedId: number | null, onSelect: (subjectId: number) => void) {
  const { activeId, picked } = useSyncExternalStore(subscribeSwitcher, readSwitcher);
  const [token] = useState(() => Symbol("subject-offer"));
  const select = useRef(onSelect);
  const offered = useRef(subjects);
  // Lists are rebuilt on every render; the ids and labels say whether anything changed.
  const key = subjects.map((s) => `${s.id}:${s.code}:${s.name}:${s.academicYear}`).join("|");
  const target = resolveSubject(subjects, { activeId, picked })?.id ?? null;

  useEffect(() => {
    select.current = onSelect;
    offered.current = subjects;
  });

  useEffect(() => {
    if (!key) return;
    offerSubjects(token, offered.current);
    return () => withdrawSubjects(token);
  }, [key, token]);

  useEffect(() => {
    if (target !== null && target !== selectedId) select.current(target);
  }, [target, selectedId]);
}
