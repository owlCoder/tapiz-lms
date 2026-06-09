// Auto-generated feature barrel. Keep exports explicit to avoid TS2308 name collisions.
export { AttendanceFilters, ExportAttendancePdfDialog, RadialProgress, SessionAttendancePanel, AttendanceTable, AbsentStudentItem, AttendanceColumn, BulkAddButton, PresentStudentItem, SessionSelector, TabButtons, AbsenceFilterBar, AbsencePanel, AbsenceStatsBar, AbsenceTable, RollingQRCard, AbsentStudentRow, AttendanceDonutChart, AttendanceModal, AttendanceModalHeader, AttendanceTabContent, PresentStudentRow, TypeBadge, TypeFilterBar, SessionsDesktopTable, SessionsMobileCards } from "./components";
export type { AttendanceStudent, AllRow } from "./components";
export type { AttendanceExportScope } from "./components/attendance/ExportAttendancePdfDialog";
export { useAbsences, useAttendances, useAttendancesFlat, useAttendanceStats, useAttendanceMatrix, useMyAttendance, useStudentStatsPaged, useSessions, useStudentSessions, useDeleteSession, useActiveSessions, useAttendancePageActions } from "./hooks";
export { attendanceService } from "@tapizlabs/sdk/resources/attendance/attendanceService";
export { sessionService } from "@tapizlabs/sdk/resources/attendance/sessionService";