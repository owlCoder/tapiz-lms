import { Calendar, FileText, QrCode } from "@tapizlabs/ui";
import { assistantRoutes } from "../../../app/routing/routeCatalog";
import type { QuickLink } from "./types";

interface QuickLinkLabels {
  qrLabel: string;
  qrMeta: string;
  scoresheetsLabel: string;
  scoresheetsMeta: string;
  calendarLabel: string;
  calendarMeta: string;
}

export function buildQuickLinks(labels: QuickLinkLabels): QuickLink[] {
  return [
    {
      label: labels.qrLabel,
      to: assistantRoutes.attendanceQrCode,
      icon: <QrCode size={18} />,
      meta: labels.qrMeta,
    },
    {
      label: labels.scoresheetsLabel,
      to: assistantRoutes.scoresheets,
      icon: <FileText size={18} />,
      meta: labels.scoresheetsMeta,
    },
    {
      label: labels.calendarLabel,
      to: assistantRoutes.attendanceCalendar,
      icon: <Calendar size={18} />,
      meta: labels.calendarMeta,
    },
  ];
}

export function buildKpiSparks({
  totalStudents,
  activeSubjCount,
  weeklyReports,
  monthlyReports,
}: {
  totalStudents: number | null;
  activeSubjCount: number | null;
  weeklyReports: Array<{ avgAttendancePct: number }>;
  monthlyReports: Array<{ studentsAtRisk: unknown[] }>;
}) {
  return {
    students: [0, totalStudents ?? 0],
    subjects: Array(9).fill(activeSubjCount ?? 0),
    attend: weeklyReports.map((report) => Math.round(report.avgAttendancePct)),
    risk: monthlyReports.map((report) => report.studentsAtRisk.length),
  };
}
