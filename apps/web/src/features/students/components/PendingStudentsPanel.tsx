import { Checkbox, Clock, Panel, EmptyState } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { SkeletonRows } from "../../../shared/components/ui/skeleton/SkeletonLoaderRows";
import { usePendingSelection } from "../hooks/usePendingSelection";
import { BulkApproveStudents } from "./bulk-approval";
import { PendingStudentRow, type PendingStudent } from "./PendingStudentRow";

interface PendingStudentsPanelProps {
  students: PendingStudent[];
  loading: boolean;
  onApprove: (student: PendingStudent) => void;
  onDelete: (student: PendingStudent) => void;
}

/** Self-registered accounts, approved one by one or many at once. */
export function PendingStudentsPanel({ students, loading, onApprove, onDelete }: PendingStudentsPanelProps) {
  const { t } = useNamespace("subjects");
  const { t: tc } = useNamespace("common");
  const selection = usePendingSelection(students.map((student) => student.id));

  return (
    <Panel title={t("studentsPage.pendingTitle")} icon={<Clock size={17} />} count={students.length}>
      {loading ? (
        <div className="border-t border-(--tapiz-card-border) p-4"><SkeletonRows /></div>
      ) : students.length === 0 ? (
        <EmptyState surface={false} size="compact" className="border-t border-(--tapiz-card-border)" icon={<Clock />} title={t("studentsPage.pendingEmpty")} description={t("studentsPage.pendingEmptyHint")} />
      ) : (
        <>
          {/* What can be done with the chosen ones, or the box that chooses them all. */}
          {selection.selectedIds.length === 0 && (
            <div className="flex min-h-12 items-center border-t border-(--tapiz-card-border) bg-(--tapiz-bg-soft) px-4 py-2">
              <Checkbox size="md" checked={false} onChange={selection.toggleAll} label={tc("bulkApproval.selectAll")} />
            </div>
          )}
          <BulkApproveStudents students={students} selection={selection} />
          <ul>
            {students.map((student) => (
              <PendingStudentRow
                key={student.id}
                student={student}
                picked={selection.isSelected(student.id)}
                onPick={() => selection.toggle(student.id)}
                onApprove={() => onApprove(student)}
                onDelete={() => onDelete(student)}
              />
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
