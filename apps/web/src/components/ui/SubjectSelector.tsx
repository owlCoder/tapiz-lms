import { useEffect, useState } from "react";
import { subjectService } from "../../services/subjectService";
import type { Subject } from "../../models/Subject";
import { Spinner } from "./Spinner";

interface SubjectSelectorProps {
  value: number | null;
  onChange: (subjectId: number) => void;
  role: "student" | "assistant";
  className?: string;
}

export function SubjectSelector({ value, onChange, role, className = "" }: SubjectSelectorProps) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = role === "student" ? subjectService.getEnrolled : subjectService.getMy;
    fetch()
      .then((r) => {
        setSubjects(r.data);
        if (r.data.length > 0 && !value) onChange(r.data[0].id);
      })
      .finally(() => setLoading(false));
  }, [role]);

  if (loading) return <Spinner size={16} className="text-gray-400" />;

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
      onChange={(e) => onChange(parseInt(e.target.value))}
    >
      {subjects.map((s) => (
        <option key={s.id} value={s.id}>
          [{s.code}] {s.name}
        </option>
      ))}
    </select>
  );
}
