import { useEffect, useRef } from "react";
import { useMySubjects, useEnrolledSubjects } from "../../../../features/subjects";
import { usePlan } from "../../../../features/plan";
import { Subject } from "../../../../shared/models/Subject";
import { SubjectPicker } from "../../shared/SubjectPicker";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

const FREE_PLAN_SUBJECT_LIMIT = 2;
const SELECTED_SUBJECT_STORAGE_KEY = "tapiz:selected-subject";

function readStoredSubjectId(role: SubjectSelectorProps["role"]): number | null {
  try {
    const stored = window.localStorage.getItem(`${SELECTED_SUBJECT_STORAGE_KEY}:${role}`);
    const id = stored ? Number.parseInt(stored, 10) : NaN;
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

function storeSelectedSubjectId(role: SubjectSelectorProps["role"], subjectId: number) {
  try {
    window.localStorage.setItem(`${SELECTED_SUBJECT_STORAGE_KEY}:${role}`, String(subjectId));
  } catch {
    // Storage can be unavailable in private/restricted browser contexts.
  }
}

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
  // Only the query for the current role runs: the other endpoint answers 403 for this role.
  const assistantQ = useMySubjects({ enabled: role !== "student" });
  const studentQ   = useEnrolledSubjects({ enabled: role === "student" });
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
    if (isLoading || subjects.length === 0) return;

    const currentSubject = value == null ? undefined : subjects.find((subject) => subject.id === value);
    if (currentSubject) {
      storeSelectedSubjectId(role, currentSubject.id);
      return;
    }

    const storedSubjectId = readStoredSubjectId(role);
    const storedSubject = storedSubjectId == null
      ? undefined
      : subjects.find((subject) => subject.id === storedSubjectId);
    const nextSubject = storedSubject ?? firstSubject;
    if (nextSubject && value !== nextSubject.id) {
      onChangeRef.current(nextSubject.id);
      onSubjectChangeRef.current?.(nextSubject);
      storeSelectedSubjectId(role, nextSubject.id);
    }
  }, [firstSubject, isLoading, role, subjects, value]);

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
        storeSelectedSubjectId(role, id);
        const found = subjects.find((s) => s.id === id);
        if (found) onSubjectChange?.(found);
      }}
    />
  );
}
