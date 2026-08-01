import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { EmptyState } from "@tapizlabs/ui";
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
    return <PageLoadingState />;
  }

  if (weeks.length === 0) {
    return <EmptyState glyph="knowledge" icon={<Icon.Book size={22} />} message={t("syllabus.student.empty")} />;
  }

  return <SyllabusWeekList subjectId={subjectId} weeks={weeks} />;
}
