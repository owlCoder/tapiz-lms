import { useEffect } from "react";
import { useMySubjects, useEnrolledSubjects } from "../../../hooks/useQueries";
import { Subject } from "../../../models/subjects/Subject";
import { Skeleton } from "../feedback/Skeleton";

interface SubjectSelectorProps {
  value: number | null;
  onChange: (subjectId: number) => void;
  onSubjectChange?: (subject: Subject) => void;
  role: "student" | "assistant";
  className?: string;
}

export function SubjectSelector({ value, onChange, onSubjectChange, role, className = "" }: SubjectSelectorProps) {
  const assistantQ = useMySubjects();
  const studentQ   = useEnrolledSubjects();
  const { data: subjects = [], isLoading } = role === "student" ? studentQ : assistantQ;

  // Auto-select first subject once data arrives
  useEffect(() => {
    if (subjects.length > 0 && !value) {
      onChange(subjects[0].id);
      onSubjectChange?.(subjects[0]);
    }
  // Only run when subjects list first becomes available
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjects.length]);

  if (isLoading) return <Skeleton className={`h-9 w-48 ${className}`} />;

  if (subjects.length === 0) {
    return (
      <span className="text-sm text-gray-400 italic">
        {role === "student" ? "Niste upisani ni na jedan predmet" : "Nemate predmeta"}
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
          [{s.code}] {s.name}
        </option>
      ))}
    </select>
  );
}
