// pages/student/StudentCalendarPage.tsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { Calendar } from "../../../shared/components/icons";
import { SessionCalendar, ExportCalendarButton } from "../../../features/calendar";
import type { MinimalSession } from "../../../features/calendar";
import { useMyAttendance } from "../../../features/attendance";
import type { MyAttendance } from "../../../shared/models/Attendance";
import { SkeletonTable } from "../../../shared/components/ui/skeleton/TableSkeletons";

export default function StudentCalendarPage() {
  const { t } = useTranslation("calendar");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const { data: attendanceData, isLoading } = useMyAttendance(subjectId);

  const attendances: MyAttendance[] = attendanceData?.attendances ?? [];

  // Map each attendance to a MinimalSession, using recordedAt as the session date
  const sessions: MinimalSession[] = attendances.map((a) => ({
    id: a.session.id,
    sessionNumber: a.session.sessionNumber,
    sessionType: a.session.sessionType,
    createdAt: a.recordedAt, // use attendance recorded date as the day marker
  }));

  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} className="text-primary-600 mt-1" />}
          title={t("student.title")}
          subtitle={t("student.subtitle")}
          action={
            <div className="flex flex-col gap-2 items-end">
              <SubjectSelector
                value={subjectId}
                onChange={setSubjectId}
                role="student"
                className="w-full sm:w-90"
              />
              {sessions.length > 0 && (
                <div className="flex justify-end">
                  <ExportCalendarButton sessions={sessions} />
                </div>
              )}
            </div>
          }
        />

        {!subjectId && <EmptyState message={t("student.selectSubject")} />}

        {subjectId && isLoading && <SkeletonTable rows={6} cols={7} />}

        {subjectId && !isLoading && attendances.length === 0 && (
          <EmptyState message={t("student.noAttendance")} />
        )}

        {subjectId && !isLoading && attendances.length > 0 && (
          <SessionCalendar
            sessions={sessions}
            myAttendances={attendances}
            showAttendance={true}
          />
        )}
      </div>
    </Layout>
  );
}

