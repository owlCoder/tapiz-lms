import { z } from "zod";

/** Mirrors `ReportData["studentsAtRisk"][number]` (`Domain/dto/reports/ReportDataDto.ts`). */
export const studentAtRiskSchema = z.object({
  studentId: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  indexNumber: z.int(),
  smer: z.string(),
  enrollmentYear: z.int(),
  attended: z.int(),
  totalSessions: z.int(),
  attendancePct: z.int(),
  remainingAllowed: z.int(),
});

/** Mirrors `ReportData["sessionAttendance"][number]`. `createdAt` is a `Date` in the DTO; `respond()`'s `serializeDates` turns it into an ISO string before validation. */
export const sessionAttendanceSchema = z.object({
  sessionNumber: z.int(),
  sessionType: z.string(),
  count: z.int(),
  pct: z.int(),
  createdAt: z.string(),
});

/** Mirrors `ReportData["lowestSessions"][number]`. */
export const lowestSessionSchema = z.object({
  sessionNumber: z.int(),
  count: z.int(),
  pct: z.int(),
});

/** Mirrors `ReportData` (`Domain/dto/reports/ReportDataDto.ts`) exactly. */
export const subjectReportSchema = z.object({
  subjectId: z.int(),
  subjectName: z.string(),
  subjectCode: z.string(),
  academicYear: z.string(),
  absenceThreshold: z.int(),
  totalSessions: z.int(),
  enrolledCount: z.int(),
  avgAttendancePct: z.int(),
  studentsAtRisk: z.array(studentAtRiskSchema),
  sessionAttendance: z.array(sessionAttendanceSchema),
  lowestSessions: z.array(lowestSessionSchema),
  periodStart: z.string(),
  periodEnd: z.string(),
});

/** Mirrors the legacy handler's `{ period: "weekly"|"monthly", reports: ReportData[] }` body (`reportRoutes.ts`, `ReportResponse` SDK model). */
export const weeklyReportResultSchema = z.object({
  period: z.literal("weekly"),
  reports: z.array(subjectReportSchema),
});

export const monthlyReportResultSchema = z.object({
  period: z.literal("monthly"),
  reports: z.array(subjectReportSchema),
});
