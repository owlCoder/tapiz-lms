// Compact colored card per student - the "grid" view mode. Click toggles present/absent.
import { Avatar, CheckCircle, Clock } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { Spinner } from "@tapizlabs/ui";
import type { Student } from "../../../../../shared/models/Student";
import type { Attendance } from "../../../../../shared/models/Attendance";

interface StudentGridCardProps {
  student: Student;
  attendance: Attendance | undefined;
  present?: boolean;
  isLoading: boolean;
  onToggle: (student: Student, attendance: Attendance | undefined) => void;
}

export function StudentGridCard({ student, attendance, present = !!attendance, isLoading, onToggle }: StudentGridCardProps) {
  const { t } = useTranslation("attendance");
  // Present without a saved record: the scan was accepted and is waiting for the batched save.
  const pending = present && !attendance;
  return (
    <button
      type="button"
      onClick={() => onToggle(student, attendance)}
      disabled={isLoading || pending}
      title={pending ? t("panel.pendingTitle") : undefined}
      className={`group relative flex items-center gap-2 rounded-lg border p-2 text-left transition-colors disabled:opacity-60 ${
        pending
          ? "border-dashed border-good/50 bg-good/5"
          : present
          ? "border-good/40 bg-good/10 hover:bg-good/15"
          : "border-border-hi bg-ink-200 hover:border-border-hi hover:bg-ink-100"
      }`}
    >
      <Avatar name={`${student.firstName} ${student.lastName}`} size="xs" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-txt-1 truncate leading-tight">{student.lastName} {student.firstName}</p>
        <p className="text-3xs text-txt-3 leading-tight">{student.smer} {student.indexNumber}/{student.enrollmentYear}</p>
      </div>
      <div className="shrink-0 w-4">
        {isLoading ? <Spinner /> : pending ? <Clock size={15} className="text-txt-3" aria-label={t("panel.pendingTitle")} /> : present ? <CheckCircle size={15} className="text-good" /> : null}
      </div>
    </button>
  );
}
