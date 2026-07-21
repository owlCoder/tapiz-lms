// pages/student/StudentCalendarPage.tsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { EmptyState } from "@tapizlabs/ui";
import { Calendar } from "@tapizlabs/ui";
import { SessionCalendar, ExportCalendarButton } from "../../../features/calendar";
import type { MinimalSession } from "../../../features/calendar";
import { useMyAttendance } from "../../../features/attendance";
import type { MyAttendance } from "../../../shared/models/Attendance";
import { SkeletonTable } from "@tapizlabs/ui";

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
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} />}
          title={t("student.title")}
          subtitle={t("student.subtitle")}
          aside={
            <SubjectSelector
              value={subjectId}
              onChange={setSubjectId}
              role="student"
              className="w-full"
            />
          }
          action={sessions.length > 0 ? <ExportCalendarButton sessions={sessions} /> : undefined}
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
  );
}


