import { useTranslation } from "react-i18next";
import { EmptyState, Skeleton } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useSyllabusWeeks } from "../hooks/useSyllabus";
import { SyllabusWeekList } from "./SyllabusWeekList";

interface StudentSyllabusPanelProps {
  subjectId: number;
}

export function StudentSyllabusPanel({ subjectId }: StudentSyllabusPanelProps) {
  const { t } = useTranslation("subjects");
  const { data: weeks = [], isLoading } = useSyllabusWeeks(subjectId);

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}
      </div>
    );
  }

  if (weeks.length === 0) {
    return <EmptyState icon={<Icon.Book size={22} />} message={t("syllabus.student.empty")} />;
  }

  return <SyllabusWeekList subjectId={subjectId} weeks={weeks} />;
}
