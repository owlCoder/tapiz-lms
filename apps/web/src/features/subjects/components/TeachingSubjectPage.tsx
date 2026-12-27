import { useState, type ReactNode } from "react";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import type { Subject } from "../../../shared/models/Subject";
import { useMySubjects } from "../hooks/useSubjectQueries";
import { NoSubjectsState } from "./NoSubjectsState";

interface TeachingSubjectPageProps {
  /** Shown when there is no active subject to work on. */
  title: string;
  /** The page for the subject chosen in the top bar; mounted anew for each subject. */
  children: (subject: Subject) => ReactNode;
}

/** A teacher's page about one subject: offers the active ones to the top bar. */
export function TeachingSubjectPage({ title, children }: TeachingSubjectPageProps) {
  const { data = [], isLoading } = useMySubjects();
  const subjects = data.filter((s) => s.isActive !== false).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const subject = subjects.find((s) => s.id === selectedId) ?? subjects[0] ?? null;

  if (isLoading) return <PageLoadingState />;

  if (!subject) {
    return (
      <div className="w-full space-y-4">
        <ScreenTitle title={title} />
        <NoSubjectsState />
      </div>
    );
  }

  return (
    <div className="w-full">
      <AssistantSubjectTabs subjects={subjects} selectedId={subject.id} onSelect={setSelectedId} />
      <div key={subject.id} className="space-y-4">{children(subject)}</div>
    </div>
  );
}
