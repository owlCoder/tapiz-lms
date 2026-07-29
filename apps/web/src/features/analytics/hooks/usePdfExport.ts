// Hook that builds PDF blobs from attendance stats and triggers downloads.
import { useCallback } from "react";
import type { Attendance } from "../../../shared/models/Attendance";
import { AttendanceStats, AttendanceMatrix } from "../../../shared/models/AttendanceStats";
import { Subject } from "../../../shared/models/Subject";
import { SessionExportRow } from "../../../shared/models/SessionExportRow";
import { env } from "../../../lib/env";
import { fetchExportBlob, downloadBlob } from "../../../lib/exportApi";

const PDF_API = env.pdfApiUrl;

/** Roster fields the sign-in sheet prints; a structural subset of `Student`. */
export interface RosterStudent {
  lastName: string;
  firstName: string;
  smer: string;
  indexNumber: number;
  enrollmentYear: number;
}

/**
 * Session identification for the sheet header. `Session` carries no date field, so `heldAt` is
 * normally omitted and the sheet prints a blank rule to write the date on.
 */
export interface RosterSession {
  sessionNumber?: number;
  sessionType?: string;
  heldAt?: string;
}

async function callPdfApiBlob(endpoint: string, payload: unknown): Promise<Blob> {
  return fetchExportBlob(`${PDF_API}/api/pdf/${endpoint}`, payload, `pdf-export:${endpoint}`);
}

async function callPdfApi(endpoint: string, payload: unknown, filename: string) {
  const blob = await callPdfApiBlob(endpoint, payload);
  downloadBlob(blob, filename);
}

export function usePdfExport() {
  const exportStats = useCallback(async (
    stats: AttendanceStats,
    matrix: AttendanceMatrix | null,
    subject: Subject,
  ) => {
    const filename = `statistike_${subject.code}_${new Date().toISOString().slice(0, 10)}.pdf`;
    await callPdfApi("stats", { stats, matrix, subject }, filename);
  }, []);

  const getStatsPdfBlob = useCallback(async (
    stats: AttendanceStats,
    matrix: AttendanceMatrix | null,
    subject: Subject,
  ): Promise<Blob> => {
    return callPdfApiBlob("stats", { stats, matrix, subject });
  }, []);

  const exportAttendances = useCallback(async (
    attendances: Attendance[],
    subject: Subject,
  ) => {
    const filename = `prisustva_${subject.code}_${new Date().toISOString().slice(0, 10)}.pdf`;
    await callPdfApi("attendances", { attendances, subject }, filename);
  }, []);

  /**
   * Blank sign-in sheet to print before a session, as the fallback when QR scanning is not usable.
   * Unlike `exportAttendances` this sends the enrolled roster and no attendance data: the sheet is
   * an empty form, not a report of what was already recorded.
   */
  const exportRosterSheet = useCallback(async (
    students: RosterStudent[],
    subject: Subject,
    session: RosterSession | null,
  ) => {
    const sessionPart = session?.sessionNumber != null ? `_T${session.sessionNumber}` : "";
    const filename = `lista_prisustva_${subject.code}${sessionPart}_${new Date().toISOString().slice(0, 10)}.pdf`;
    await callPdfApi(
      "roster",
      {
        subject: { name: subject.name, code: subject.code },
        session: session ?? undefined,
        students,
      },
      filename,
    );
  }, []);

  const exportSessions = useCallback(async (
    sessions: SessionExportRow[],
    subjectName: string,
  ) => {
    const slug = subjectName.toLowerCase().replace(/\s+/g, "_");
    const filename = `termini_${slug}_${new Date().toISOString().slice(0, 10)}.pdf`;
    await callPdfApi(
      "sessions",
      { subjectName, exportedAt: new Date().toISOString(), sessions },
      filename,
    );
  }, []);

  return { exportStats, getStatsPdfBlob, exportAttendances, exportRosterSheet, exportSessions };
}
