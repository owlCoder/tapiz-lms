import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useMySubjects, useEnrolledSubjects } from "../../../../features/subjects/hooks/useSubjectQueries";
import { usePlan } from "../../../../features/plan/hooks/usePlan";
import { Subject } from "../../../../shared/models/Subject";
import { Skeleton } from "../skeleton/Skeleton";

const FREE_PLAN_SUBJECT_LIMIT = 2;

interface SubjectSelectorProps {
  value: number | null;
  onChange: (subjectId: number) => void;
  onSubjectChange?: (subject: Subject) => void;
  role: "student" | "assistant";
  className?: string;
}

export function SubjectSelector({ value, onChange, onSubjectChange, role, className = "" }: SubjectSelectorProps) {
  const { t } = useTranslation("subjects");
  const { isStarter } = usePlan();
  const assistantQ = useMySubjects();
  const studentQ   = useEnrolledSubjects();
  const { data: rawSubjects = [], isLoading } = role === "student" ? studentQ : assistantQ;

  // Sort by sortOrder so dropdown reflects user's preferred order
  const sorted = [...rawSubjects].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const subjects = role === "assistant" && isStarter ? sorted.slice(0, FREE_PLAN_SUBJECT_LIMIT) : sorted;

  useEffect(() => {
    if (subjects.length > 0 && !value) {
      onChange(subjects[0].id);
      onSubjectChange?.(subjects[0]);
    }
  }, [subjects.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) return <Skeleton className={`h-9 w-48 ${className}`} />;

  if (subjects.length === 0) {
    return (
      <span className="text-sm text-gray-400 italic">
        {role === "student" ? t("selector.emptyStudent") : t("selector.emptyAssistant")}
      </span>
    );
  }

  return (
    <select
      className={`input-field text-sm ${className}`}
      value={value ?? ""}
      onChange={(e) => {
        const id = parseInt(e.target.value);
        onChange(id);
        const found = subjects.find((s) => s.id === id);
        if (found) onSubjectChange?.(found);
      }}
    >
      {subjects.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}{s.academicYear ? `` : ""} {s.academicYear}
        </option>
      ))}
    </select>
  );
}
