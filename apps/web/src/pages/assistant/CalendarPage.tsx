// pages/assistant/CalendarPage.tsx
import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { SessionCalendar } from "../../components/calendar/SessionCalendar";
import { EmptyState } from "../../components/shared/EmptyState";
import { Calendar, Info } from "../../components/icons";
import { sessionService } from "../../services/sessionService";
import { subjectService } from "../../services/subjectService";

export default function CalendarPage() {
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
          title="Kalendar termina"
          subtitle="Pregled svih termina po predmetima"
        />

        {isLoading && (
          <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-6 animate-pulse">
            {/* View toggle / month navigation placeholder */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex gap-2">
                <div className="w-10 h-9 bg-gray-200 rounded-lg" />
                <div className="w-10 h-9 bg-gray-200 rounded-lg" />
                <div className="h-9 bg-gray-200 rounded-lg w-32" />
              </div>
              <div className="flex gap-2">
                <div className="w-20 h-9 bg-gray-200 rounded-lg" />
                <div className="w-20 h-9 bg-gray-200 rounded-lg" />
              </div>
            </div>

            {/* Calendar header (days of week) */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {["PON", "UTO", "SRE", "ČET", "PET", "SUB", "NED"].map((i) => (
                <div key={i} className="h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                  <div className="h-3 w-8 bg-gray-200 rounded" />
                </div>
              ))}
            </div>

            {/* Calendar grid (5 rows of weeks) */}
            <div className="grid grid-cols-7 grid-rows-5 gap-1">
              {Array.from({ length: 35 }).map((_, i) => (
                <div key={i} className="aspect-square p-1 border border-gray-100 rounded-lg bg-gray-50">
                  <div className="h-5 w-5 bg-gray-200 rounded-full mb-1" />
                  <div className="space-y-1">
                    <div className="h-2 bg-gray-200 rounded w-3/4" />
                    <div className="h-2 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>

            {/* Optional: legend or extra controls */}
            <div className="flex justify-between mt-4 pt-2">
              <div className="flex gap-3">
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded-full bg-gray-200" />
                  <div className="h-2 bg-gray-200 rounded w-16" />
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded-full bg-gray-200" />
                  <div className="h-2 bg-gray-200 rounded w-16" />
                </div>
              </div>
              <div className="h-3 bg-gray-200 rounded w-24" />
            </div>
          </div>
        )}

        {!isLoading && sessions.length === 0 && (
          <EmptyState icon={<Info size={24} className="text-primary-700" />} message="Nema kreiranih termina" />
        )}

        {!isLoading && sessions.length > 0 && (
          <SessionCalendar sessions={sessions} showAttendance={false} />
        )}
      </div>
    </Layout>
  );
}