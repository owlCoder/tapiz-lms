import type { MinimalSession } from "../components/types";
import type { CalendarExportSession } from "./ics";

/**
 * Maps the app's {@link MinimalSession} shape onto the generic
 * {@link CalendarExportSession} used by the ICS generator. The session's
 * `createdAt` acts as the event start; duration is left to the generator default.
 */
export function minimalSessionToExport(
  session: MinimalSession,
  fallbackTitle: string,
): CalendarExportSession {
  const title = session.subjectName
    ? `${session.subjectName} - ${fallbackTitle}`
    : fallbackTitle;
  return {
    id: session.id,
    title,
    type: session.sessionType,
    start: session.createdAt,
  };
}
