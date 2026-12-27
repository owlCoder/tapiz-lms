import { useState } from "react";
import type { StudentSubject } from "../../../shared/models/StudentSubject";
import { AssistantPanel } from "./AssistantPanel";
import { EnrolledStudentsPanel } from "./EnrolledStudentsPanel";
import { EnrollStudentsDialog, type EnrollStudentsDialogProps } from "./EnrollStudentsDialog";
import { SubjectHeader, type SubjectHeaderProps } from "./SubjectHeader";

interface SubjectDetailPanelProps extends SubjectHeaderProps {
  enrolled: {
    students: StudentSubject[];
    loading: boolean;
    page: number;
    onPageChange: (page: number) => void;
    busyId: number | null;
    onUnenroll: (studentId: number) => void;
    removingAll: boolean;
    onBatchUnenroll: (studentIds: number[]) => Promise<void>;
  };
  available: Omit<EnrollStudentsDialogProps, "subjectName" | "onClose">;
  onShowToast: (message: string, ok: boolean) => void;
}

/** The chosen subject with its students and teaching staff. */
export function SubjectDetailPanel({ enrolled, available, onShowToast, ...header }: SubjectDetailPanelProps) {
  const [adding, setAdding] = useState(false);
  const { subject } = header;

  return (
    <div data-help="subject" className="min-w-0 space-y-4">
      <SubjectHeader {...header} />
      {subject.isActive && (
        <>
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <EnrolledStudentsPanel {...enrolled} onAdd={() => setAdding(true)} />
            <AssistantPanel subjectId={subject.id} isOwner onShowToast={onShowToast} />
          </div>
          {adding && <EnrollStudentsDialog {...available} subjectName={`${subject.name} · ${subject.academicYear}`} onClose={() => setAdding(false)} />}
        </>
      )}
    </div>
  );
}
