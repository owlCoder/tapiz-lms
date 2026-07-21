// pages/assistant/CalendarPage.tsx
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { SessionCalendar } from "../../../features/calendar";
import { EmptyState } from "@tapizlabs/ui";
import { Calendar, Info } from "@tapizlabs/ui";
import { sessionService } from "../../../features/attendance";
import { subjectService } from "../../../features/subjects";
import { SkeletonCalendarPage } from "../../../shared/components/ui/skeleton/CalendarSkeleton";
import { InfoBanner } from "@tapizlabs/ui";
import { mapWithConcurrency } from "../../../utils/concurrency";

export default function CalendarPage() {
  const { t } = useTranslation("calendar");
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["calendar-sessions"],
    queryFn: async () => {
      const subjects = await subjectService.getMy();
      const arrays = await mapWithConcurrency(subjects.data, 4, (s) =>
        sessionService.getAll(s.id).then((r) =>
          r.data.map((session) => ({
            ...session,
            subjectName: s.name,
            assistantName: `${session.assistant.firstName} ${session.assistant.lastName}`,
          }))
        )
      );
      return arrays.flat();
    },
    staleTime: 5 * 60 * 1000, // 5 minuta
  });

  return (
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} className="text-primary-300 mt-1" />}
          title={t("page.title")}
          subtitle={t("page.subtitle")}
        />

        {!isLoading && (
          <InfoBanner text={t("page.info")} />
        )}

        {isLoading && (
          <SkeletonCalendarPage />
        )}

        {!isLoading && sessions.length === 0 && (
          <EmptyState icon={<Info size={24} className="text-primary-300" />} message={t("page.empty")} />
        )}

        {!isLoading && sessions.length > 0 && (
          <SessionCalendar sessions={sessions} showAttendance={false} />
        )}
      </div>
  );
}


