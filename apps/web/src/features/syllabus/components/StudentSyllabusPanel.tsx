import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { Book, EmptyState } from "@tapizlabs/ui";
import { useSyllabusWeeks } from "../hooks/useSyllabus";
import { SyllabusWeekList } from "./SyllabusWeekList";

interface StudentSyllabusPanelProps {
  subjectId: number;
}

export function StudentSyllabusPanel({ subjectId }: StudentSyllabusPanelProps) {
  const { t } = useTranslation("subjects");
  const { data: weeks = [], isLoading } = useSyllabusWeeks(subjectId);

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (weeks.length === 0) {
    return <EmptyState icon={<Book size={22} />} title={t("syllabus.student.empty")} description={t("syllabus.student.emptyHint")} />;
  }

  return <SyllabusWeekList subjectId={subjectId} weeks={weeks} />;
}
