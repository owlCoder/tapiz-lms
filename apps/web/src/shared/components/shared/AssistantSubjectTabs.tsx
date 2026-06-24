import type { Subject } from "../../models/Subject";
import { SubjectPicker } from "./SubjectPicker";

interface AssistantSubjectTabsProps {
  subjects: Subject[];
  selectedId: number | null;
  onSelect: (subjectId: number) => void;
}

export function AssistantSubjectTabs({ subjects, selectedId, onSelect }: AssistantSubjectTabsProps) {
  return <SubjectPicker subjects={subjects} selectedId={selectedId} onSelect={onSelect} />;
}
