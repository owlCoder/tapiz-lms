// Auto-generated feature barrel. Keep exports explicit to avoid TS2308 name collisions.
export { CalendarDayDetail, CalendarHeader, DayCell, SessionCalendar, ExportCalendarButton } from "./components";
export type { DayCellSession, DayCellProps, MinimalSession, ExportCalendarButtonProps } from "./components";
export {
  generateIcsCalendar,
  escapeIcsText,
  formatIcsDateUtc,
  foldIcsLine,
  downloadIcsFile,
  minimalSessionToExport,
} from "./utils";
export type { CalendarExportSession, IcsOptions } from "./utils";
