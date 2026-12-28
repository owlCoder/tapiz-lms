import type { Subject } from "../../../shared/models/Subject";

export interface SubjectListPanelProps {
  subjects: Subject[];
  inactiveSubjects: Subject[];
  /** Number of academic years behind each row, by the id of the row's subject. */
  yearCounts: ReadonlyMap<number, number>;
  selectedSubjectId: number | null;
  onSelect: (subject: Subject) => void;
  onHover: (subjectId: number) => void;
  onCreate: () => void;
  onReorder: (orderedIds: number[]) => void;
}
