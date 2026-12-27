import { useMySubjects, useEnrolledSubjects } from "../../../../features/subjects";
import { Subject } from "../../../../shared/models/Subject";
import { SubjectPicker } from "../../shared/SubjectPicker";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

interface SubjectSelectorProps {
  value: number | null;
  onChange: (subjectId: number) => void;
  onSubjectChange?: (subject: Subject) => void;
  role: "student" | "assistant";
  className?: string;
  /** Parent pages that own the single page loader can suppress this compact fallback. */
  showLoadingState?: boolean;
}

export function SubjectSelector({ value, onChange, onSubjectChange, role, className = "", showLoadingState = true }: SubjectSelectorProps) {
  const { t } = useNamespace("subjects");
  // Only the query for the current role runs: the other endpoint answers 403 for this role.
  const assistantQ = useMySubjects({ enabled: role !== "student" });
  const studentQ   = useEnrolledSubjects({ enabled: role === "student" });
  const { data: rawSubjects = [], isLoading } = role === "student" ? studentQ : assistantQ;

  const subjects = [...rawSubjects].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  if (isLoading) {
    return showLoadingState
      ? <PageLoadingState size="compact" className={className} />
      : <div aria-hidden="true" className={className} />;
  }

  if (subjects.length === 0) {
    return (
      <span className="text-sm text-txt-3 italic">
        {role === "student" ? t("selector.emptyStudent") : t("selector.emptyAssistant")}
      </span>
    );
  }

  return (
    <SubjectPicker
      subjects={subjects}
      selectedId={value}
      onSelect={(id) => {
        onChange(id);
        const found = subjects.find((s) => s.id === id);
        if (found) onSubjectChange?.(found);
      }}
    />
  );
}
