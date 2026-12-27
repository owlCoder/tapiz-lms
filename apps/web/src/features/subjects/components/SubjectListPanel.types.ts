import type { Subject } from "../../../shared/models/Subject";

export interface SubjectListPanelProps {
  subjects: Subject[];
  inactiveSubjects: Subject[];
  selectedSubjectId: number | null;
  onSelect: (subject: Subject) => void;
  onHover: (subjectId: number) => void;
  onCreate: () => void;
  onReorder: (orderedIds: number[]) => void;
}
