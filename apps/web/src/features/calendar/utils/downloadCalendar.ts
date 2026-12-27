import { downloadIcsFile } from "./downloadIcs";
import { generateIcsCalendar, type CalendarExportSession } from "./ics";

/** Saves the events as one .ics file. */
export function downloadCalendar(events: CalendarExportSession[]) {
  downloadIcsFile(generateIcsCalendar(events));
}
