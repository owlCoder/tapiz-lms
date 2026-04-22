// pages/assistant/CalendarPage.tsx
import { useState, useEffect } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { SessionCalendar } from "../../components/calendar/SessionCalendar";
import { SkeletonTable } from "../../components/ui/feedback/Skeleton";
import { EmptyState } from "../../components/shared/EmptyState";
import { Calendar } from "../../components/icons";
import { sessionService } from "../../services/sessionService";
import { subjectService } from "../../services/subjectService";
import type { Session } from "../../models/sessions/Session";

type EnrichedSession = Session & { subjectName: string };

export default function CalendarPage() {
  const [sessions, setSessions] = useState<EnrichedSession[]>([]);
  const [loading, setLoading] = useState(true); // ← start as true

  useEffect(() => {
    // No setLoading(true) here – already true from initial state
    subjectService
      .getMy()
      .then((r) =>
        Promise.all(
          r.data.map((subject) =>
            sessionService
              .getAll(subject.id)
              .then((r) =>
                r.data.map((session) => ({ ...session, subjectName: subject.name }))
              )
          )
        )
      )
      .then((arrays) => setSessions(arrays.flat()))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false)); // ← still set to false when done
  }, []); // dependency array stays empty

  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} className="text-primary-600 mt-1" />}
          title="Kalendar termina"
          subtitle="Pregled svih termina po predmetima"
        />

        {loading && <SkeletonTable rows={6} cols={7} />}

        {!loading && sessions.length === 0 && (
          <EmptyState message="Nema kreiranih termina." />
        )}

        {!loading && sessions.length > 0 && (
          <SessionCalendar sessions={sessions} showAttendance={false} />
        )}
      </div>
    </Layout>
  );
}