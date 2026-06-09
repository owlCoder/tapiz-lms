import type { Subject } from "../../models/Subject";
import { SubjectPicker } from "./SubjectPicker";

interface AssistantSubjectPickerProps {
  subjects: Subject[];
  selectedId: number | null;
  onSelect: (subjectId: number) => void;
  className?: string;
}

export function AssistantSubjectPicker({
  subjects,
  selectedId,
  onSelect,
  className = "",
}: AssistantSubjectPickerProps) {
  return <SubjectPicker subjects={subjects} selectedId={selectedId} onSelect={onSelect} className={className} />;
}
