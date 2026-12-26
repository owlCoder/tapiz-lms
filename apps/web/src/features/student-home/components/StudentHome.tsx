import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Icons } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { dateLocale } from "../../../utils/date";
import { useUpcomingAgenda } from "../../agenda";
import { useAuth } from "../../auth";
import { DashboardSections, useDashboardCustomization, type DashboardSectionDef } from "../../personalization";
import { usePlan } from "../../plan";
import { useStudentMe } from "../../students";
import { useEnrolledSubjects } from "../../subjects";
import { useCurrentSemester, useOpenSession } from "../hooks/useStudentHome";
import { nextDeadline, upcomingDeadlines } from "../models/deadlines";
import { DeadlinesCard } from "./DeadlinesCard";
import { NewsCard } from "./NewsCard";
import { NextCard } from "./NextCard";
import { SemesterCard } from "./SemesterCard";
import { SubjectsCard } from "./SubjectsCard";
import "./student-home.css";

const STARTER_SUBJECT_LIMIT = 2;

export function StudentHome() {
  const { t } = useNamespace("dashboard");
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isStarter } = usePlan();
  const now = useMemo(() => new Date(), []);
  const { data: profile } = useStudentMe();
  const { data: enrolled = [] } = useEnrolledSubjects();
  const subjects = useMemo(() => {
    const sorted = [...enrolled].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return isStarter ? sorted.slice(0, STARTER_SUBJECT_LIMIT) : sorted;
  }, [enrolled, isStarter]);

  const semester = useCurrentSemester(now);
  const open = useOpenSession(subjects);
  const { data: agenda } = useUpcomingAgenda();
  const deadlines = useMemo(() => upcomingDeadlines(agenda?.items ?? [], now), [agenda, now]);

  const hour = now.getHours();
  const greeting = t(hour >= 6 && hour < 12 ? "greetings.morning" : hour < 20 ? "greetings.afternoon" : "greetings.evening");
  const running = semester && semester.current >= 1 && semester.current <= semester.weeks;
  const today = now.toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const sections: DashboardSectionDef[] = [
    {
      id: "timeline",
      title: t("studentHome.timeline"),
      render: () => (semester ? <SemesterCard semester={semester} /> : null),
    },
    {
      id: "overview",
      title: t("studentHome.today"),
      render: () => (
        <div className="home-today">
          <NextCard open={open} next={nextDeadline(deadlines)} />
          <DeadlinesCard deadlines={deadlines} now={now} />
          <NewsCard />
        </div>
      ),
    },
    {
      id: "subject",
      title: t("studentHome.subjects"),
      required: true,
      render: () => <SubjectsCard subjects={subjects} />,
    },
  ];

  const dash = useDashboardCustomization({
    sections,
    defaultShortcuts: [
      { id: "/dashboard/scan", label: t("common:nav.scanQr"), meta: t("student.heroScanMeta"), icon: Icons.scan, to: "/dashboard/scan" },
      { id: "/dashboard/my-qr", label: t("common:nav.myQr"), meta: t("student.heroMyQrMeta"), icon: Icons.qrCode, to: "/dashboard/my-qr" },
    ],
    maxShortcuts: 6,
    homeRoute: "/dashboard",
  });

  return (
    <div className="pb-4">
      <DashboardSections
        customization={dash}
        header={(customizeButton) => (
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-txt-1">
                {greeting}, {profile?.firstName || user?.firstName || t("student.greetingFallback")}
              </h1>
              <p className="text-sm text-txt-3">
                <span className="first-letter:uppercase">{today}</span>
                {running ? ` · ${semester.name}, ${t("studentHome.week", { current: semester.current, total: semester.weeks })}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {/* On phones the bottom bar already carries the shortcuts. */}
              <div className="hidden flex-wrap gap-2 sm:flex">
                {dash.shortcuts.map((shortcut) => (
                  <Button key={shortcut.id} variant="secondary" size="sm" icon={shortcut.icon} onClick={() => navigate(shortcut.to!)}>
                    {shortcut.label}
                  </Button>
                ))}
              </div>
              {customizeButton}
            </div>
          </header>
        )}
      />
    </div>
  );
}
