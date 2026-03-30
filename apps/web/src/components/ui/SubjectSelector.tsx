import { useEffect, useState } from "react";
import { subjectService } from "../../services/subjectService";
import type { Subject } from "../../models/subjects/Subject";
import { Skeleton } from "./Skeleton";

interface SubjectSelectorProps {
  value: number | null;
  onChange: (subjectId: number) => void;
  onSubjectChange?: (subject: Subject) => void;
  role: "student" | "assistant";
  className?: string;
}

export function SubjectSelector({ value, onChange, onSubjectChange, role, className = "" }: SubjectSelectorProps) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = role === "student" ? subjectService.getEnrolled : subjectService.getMy;
    fetch()
      .then((r) => {
        setSubjects(r.data);
        if (r.data.length > 0 && !value) {
          onChange(r.data[0].id);
          onSubjectChange?.(r.data[0]);
        }
      })
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  if (loading) return <Skeleton className={`h-9 w-48 ${className}`} />;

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
