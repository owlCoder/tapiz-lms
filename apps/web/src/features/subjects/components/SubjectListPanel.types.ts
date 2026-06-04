import type { Subject } from "../../../shared/models/Subject";
import type { SubjectTab } from "../types";

export type SubjectListPanelProps = {
  subjects: Subject[];
  inactiveSubjects: Subject[];
  tab: SubjectTab;
  selectedSubjectId: number | null;
  onTabChange: (tab: SubjectTab) => void;
  onSelect: (subject: Subject) => void;
  onEdit?: (subject: Subject) => void;
  onDeactivate?: (subject: Subject) => void;
  onActivate?: (subject: Subject) => void;
  onToggleSelfEnrollment?: (subject: Subject, enabled: boolean) => void;
  onHover: (id: number) => void;
  onReorder?: (orderedIds: number[]) => void;
  isFreePlan?: boolean;
  onUpgrade?: () => void;
  onNew?: () => void;
};

export type SortableSubjectCardProps = {
  subject: Subject;
  isSelected: boolean;
  onSelect: () => void;
  onEdit?: () => void;
  onDeactivate?: () => void;
  onToggleSelfEnrollment?: (enabled: boolean) => void;
  onHover: () => void;
};
