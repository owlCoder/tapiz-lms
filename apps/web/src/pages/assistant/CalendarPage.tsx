// Assistant page — calendar overview of sessions per subject.
import { useState } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import { SessionCalendar } from "../../components/calendar/SessionCalendar";
import { SkeletonTable } from "../../components/ui/feedback/Skeleton";
import { EmptyState } from "../../components/shared/EmptyState";
import { Calendar } from "../../components/icons";
import { sessionService } from "../../services/sessionService";
import type { Session } from "../../models/sessions/Session";
import { useEffect } from "react";

export default function CalendarPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [sessions, setSessions]   = useState<Session[]>([]);
  const [loading, setLoading]     = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!subjectId) { setSessions([]); return; }
    setLoading(true);
    sessionService
      .getAll(subjectId)
      .then((r) => setSessions(r.data))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false));
  }, [subjectId]);

  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} className="text-primary-600 mt-1" />}
          title="Kalendar termina"
          subtitle="Pregled kada su termini održani po predmetu"
          action={
            <SubjectSelector
              value={subjectId}
              onChange={setSubjectId}
              role="assistant"
            />
          }
        />

        {!subjectId && (
          <EmptyState message="Odaberite predmet da vidite kalendar termina" />
        )}

        {subjectId && loading && <SkeletonTable rows={6} cols={7} />}

        {subjectId && !loading && sessions.length === 0 && (
          <EmptyState message="Nema kreiranih termina za ovaj predmet." />
        )}

        {subjectId && !loading && sessions.length > 0 && (
          <SessionCalendar sessions={sessions} showAttendance={false} />
        )}
      </div>
    </Layout>
  );
}
