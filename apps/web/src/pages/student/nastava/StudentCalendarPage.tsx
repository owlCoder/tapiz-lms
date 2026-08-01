// pages/student/StudentCalendarPage.tsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { Calendar } from "@tapizlabs/ui";
import { SessionCalendar, ExportCalendarButton } from "../../../features/calendar";
import type { MinimalSession } from "../../../features/calendar";
import { useMyAttendance } from "../../../features/attendance";
import type { MyAttendance } from "../../../shared/models/Attendance";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useEnrolledSubjects } from "../../../features/subjects";

export default function StudentCalendarPage() {
  const { t } = useTranslation("calendar");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const { data: subjects = [], isLoading: subjectsLoading } = useEnrolledSubjects();
  const { data: attendanceData, isLoading } = useMyAttendance(subjectId);
  const initialSubjectLoading = subjectsLoading || (subjectId === null && subjects.length > 0);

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
              showLoadingState={false}
            />
          }
          action={sessions.length > 0 ? <ExportCalendarButton sessions={sessions} /> : undefined}
        />

        {initialSubjectLoading ? (
          <PageLoadingState />
        ) : !subjectId ? (
          <section className="relative isolate flex min-h-80 items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-ink-200 px-6 py-12 text-center shadow-sm">
            <Calendar aria-hidden="true" className="absolute -bottom-12 -left-10 h-40 w-40 -rotate-12 text-primary-300 opacity-[0.06]" />
            <Calendar aria-hidden="true" className="absolute -right-10 -top-12 h-40 w-40 rotate-12 text-primary-300 opacity-[0.07]" />
            <div className="relative z-10">
              <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/10 text-primary-300 shadow-sm">
                <Calendar size={27} />
              </span>
              <h3 className="text-lg font-semibold text-txt-1">{t("student.selectSubject")}</h3>
            </div>
          </section>
        ) : null}

        {!initialSubjectLoading && subjectId && isLoading ? (
          <div className="grid min-h-110 overflow-hidden rounded-2xl border border-border/60 bg-ink-200">
            <PageLoadingState />
          </div>
        ) : null}

        {!initialSubjectLoading && subjectId && !isLoading && attendances.length === 0 && (
          <section className="relative isolate flex min-h-80 items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-ink-200 px-6 py-12 text-center shadow-sm">
            <Calendar aria-hidden="true" className="absolute -bottom-12 -left-10 h-40 w-40 -rotate-12 text-primary-300 opacity-[0.06]" />
            <Calendar aria-hidden="true" className="absolute -right-10 -top-12 h-40 w-40 rotate-12 text-primary-300 opacity-[0.07]" />
            <div className="relative z-10">
              <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/10 text-primary-300 shadow-sm">
                <Calendar size={27} />
              </span>
              <h3 className="text-lg font-semibold text-txt-1">{t("student.noAttendance")}</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-txt-3">{t("student.subtitle")}</p>
            </div>
          </section>
        )}

        {!initialSubjectLoading && subjectId && !isLoading && attendances.length > 0 && (
          <SessionCalendar
            sessions={sessions}
            myAttendances={attendances}
            showAttendance={true}
          />
        )}
      </div>
  );
}
