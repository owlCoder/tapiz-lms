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
import { Skeleton } from "@tapizlabs/ui";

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

        {!subjectId ? (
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

        {subjectId && isLoading ? (
          <div className="grid min-h-110 overflow-hidden rounded-2xl border border-border/60 bg-ink-200 lg:grid-cols-[minmax(420px,0.95fr)_minmax(0,1.05fr)]">
            <div className="border-b border-border/50 p-5 lg:border-b-0 lg:border-r">
              <div className="mb-5 flex items-center justify-between">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-9 w-20 rounded-xl" />
              </div>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 35 }, (_, index) => (
                  <Skeleton key={index} className="aspect-square rounded-xl" />
                ))}
              </div>
            </div>
            <div className="flex items-center justify-center p-6">
              <Skeleton className="h-44 w-full max-w-sm rounded-2xl" />
            </div>
          </div>
        ) : null}

        {subjectId && !isLoading && attendances.length === 0 && (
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

