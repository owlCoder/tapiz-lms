import { useSubjectSwitcher } from "../../subject-switcher/useSubjectSwitcher";
import type { Subject } from "../../models/Subject";

interface SubjectPickerProps {
  subjects: Subject[];
  selectedId: number | null;
  onSelect: (subjectId: number) => void;
}

/** Nothing on the page itself: it puts the page's subjects into the top bar. */
export function SubjectPicker({ subjects, selectedId, onSelect }: SubjectPickerProps) {
  useSubjectSwitcher(subjects, selectedId, onSelect);
  return null;
}
