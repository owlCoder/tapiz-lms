import { useEffect, useRef } from "react";
import { useMySubjects, useEnrolledSubjects } from "../../../../features/subjects";
import { usePlan } from "../../../../features/plan";
import { Subject } from "../../../../shared/models/Subject";
import { SubjectPicker } from "../../shared/SubjectPicker";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

const FREE_PLAN_SUBJECT_LIMIT = 2;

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
  const { isStarter } = usePlan();
  const assistantQ = useMySubjects();
  const studentQ   = useEnrolledSubjects();
  const { data: rawSubjects = [], isLoading } = role === "student" ? studentQ : assistantQ;

  // Sort by sortOrder so dropdown reflects user's preferred order
  const sorted = [...rawSubjects].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const subjects = isStarter ? sorted.slice(0, FREE_PLAN_SUBJECT_LIMIT) : sorted;
  const firstSubject = subjects[0];
  const onChangeRef = useRef(onChange);
  const onSubjectChangeRef = useRef(onSubjectChange);

  useEffect(() => {
    onChangeRef.current = onChange;
    onSubjectChangeRef.current = onSubjectChange;
  }, [onChange, onSubjectChange]);

  useEffect(() => {
    if (firstSubject && !value) {
      onChangeRef.current(firstSubject.id);
      onSubjectChangeRef.current?.(firstSubject);
    }
  }, [firstSubject, value]);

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
      className={className}
      onSelect={(id) => {
        onChange(id);
        const found = subjects.find((s) => s.id === id);
        if (found) onSubjectChange?.(found);
      }}
    />
  );
}
