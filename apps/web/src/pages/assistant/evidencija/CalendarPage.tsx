// pages/assistant/CalendarPage.tsx
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { SessionCalendar } from "../../../features/calendar/components/SessionCalendar";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { Calendar, Info } from "../../../shared/components/icons";
import { sessionService } from "../../../features/attendance/services/sessionService";
import { subjectService } from "../../../features/subjects/services/subjectService";
import { SkeletonCalendarPage } from "../../../shared/components/ui/skeleton/CalendarSkeleton";

export default function CalendarPage() {
  const { t } = useTranslation("calendar");
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["calendar-sessions"],
    queryFn: async () => {
      const subjects = await subjectService.getMy();
      const arrays = await Promise.all(
        subjects.data.map((s) =>
          sessionService.getAll(s.id).then((r) =>
            r.data.map((session) => ({ ...session, subjectName: s.name }))
          )
        )
      );
      return arrays.flat();
    },
    staleTime: 5 * 60 * 1000, // 5 minuta
  });

  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} className="text-primary-600 mt-1" />}
          title={t("page.title")}
          subtitle={t("page.subtitle")}
        />

        {!isLoading && (
          <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
            <Info size={14} className="shrink-0 mt-0.5" />
            <p>
              {t("page.info")}
            </p>
          </div>
        )}

        {isLoading && (
          <SkeletonCalendarPage />
        )}

        {!isLoading && sessions.length === 0 && (
          <EmptyState icon={<Info size={24} className="text-primary-700" />} message={t("page.empty")} />
        )}

        {!isLoading && sessions.length > 0 && (
          <SessionCalendar sessions={sessions} showAttendance={false} />
        )}
      </div>
    </Layout>
  );
}