// Auto-generated feature barrel. Keep exports explicit to avoid TS2308 name collisions.
export { AttendanceFilters, ExportAttendancePdfDialog, PrintRosterDialog, RadialProgress, SessionAttendancePanel, AttendanceTable, BulkAddButton, SessionSelector, StudentGridCard, AbsenceFilterBar, AbsencePanel, AbsenceStatsBar, AbsenceTable, RollingQRCard, AbsentStudentRow, AttendanceDonutChart, AttendanceModal, AttendanceModalHeader, AttendanceTabContent, PresentStudentRow, TypeBadge, TypeFilterBar, SessionsDesktopTable, SessionsMobileCards } from "./components";
export type { AttendanceStudent, AllRow } from "./components";
export type { AttendanceExportScope } from "./components/attendance/ExportAttendancePdfDialog";
export { useAbsences, useAttendances, useAttendancesFlat, useAttendanceStats, useAttendanceMatrix, useAttendanceWeeklyTrend, useAttendanceHeatmap, useMyAttendance, useMyAllAttendance, useStudentStatsPaged, useSessions, useStudentSessions, useDeleteSession, useActiveSessions, useAttendancePageActions } from "./hooks";
export { attendanceService } from "@tapizlabs/sdk/attendance";
export { sessionService } from "@tapizlabs/sdk/attendance";