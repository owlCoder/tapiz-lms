// pages/student/StudentCalendarPage.tsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { Calendar, EmptyState } from "@tapizlabs/ui";
import { SessionCalendar, ExportCalendarButton } from "../../../features/calendar";
import type { MinimalSession } from "../../../features/calendar";
import { useMyAttendance } from "../../../features/attendance";
import type { MyAttendance } from "../../../shared/models/Attendance";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useEnrolledSubjects } from "../../../features/subjects";

export default function StudentCalendarPage() {
  const { t } = useTranslation("calendar");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const effectiveSubjectId = subjectId;
  const { data: subjects = [], isLoading: subjectsLoading } = useEnrolledSubjects();
  const { data: attendanceData, isLoading } = useMyAttendance(effectiveSubjectId);
  const initialSubjectLoading = subjectsLoading || (effectiveSubjectId === null && subjects.length > 0);

  const attendances: MyAttendance[] = attendanceData?.attendances ?? [];

  // Map each attendance to a MinimalSession, using recordedAt as the session date
  const sessions: MinimalSession[] = attendances.map((a) => ({
    id: a.session.id,
    sessionNumber: a.session.sessionNumber,
    sessionType: a.session.sessionType,
    createdAt: a.recordedAt, // use attendance recorded date as the day marker
  }));

  return (
      <div className="flex w-full flex-col gap-6 px-2 py-6" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} />}
          title={t("student.title")}
          subtitle={t("student.subtitle")}
          aside={
            <SubjectSelector
              value={effectiveSubjectId}
              onChange={setSubjectId}
              role="student"
              className="w-full"
              showLoadingState={false}
            />
          }
          action={sessions.length > 0 ? <ExportCalendarButton sessions={sessions} /> : undefined}
        />

        {initialSubjectLoading ? (
          <PageLoadingState />
        ) : !effectiveSubjectId ? (
          <EmptyState
            glyph="schedule"
            icon={<Calendar size={24} />}
            title={t("student.selectSubject")}
            size="large"
          />
        ) : null}

        {!initialSubjectLoading && effectiveSubjectId && isLoading ? (
          <div className="grid min-h-110 overflow-hidden rounded-2xl border border-border/60 bg-ink-200">
            <PageLoadingState />
          </div>
        ) : null}

        {!initialSubjectLoading && effectiveSubjectId && !isLoading && attendances.length === 0 && (
          <EmptyState
            glyph="schedule"
            icon={<Calendar size={24} />}
            title={t("student.noAttendance")}
            description={t("student.subtitle")}
            size="large"
          />
        )}

        {!initialSubjectLoading && effectiveSubjectId && !isLoading && attendances.length > 0 && (
          <SessionCalendar
            sessions={sessions}
            myAttendances={attendances}
            showAttendance={true}
          />
        )}
      </div>
  );
}
