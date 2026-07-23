// Hook that builds PDF blobs from attendance stats and triggers downloads.
import { useCallback } from "react";
import type { Attendance } from "../../../shared/models/Attendance";
import { AttendanceStats, AttendanceMatrix } from "../../../shared/models/AttendanceStats";
import { Subject } from "../../../shared/models/Subject";
import { SessionExportRow } from "../../../shared/models/SessionExportRow";
import { env } from "../../../lib/env";
import { fetchExportBlob, downloadBlob } from "../../../lib/exportApi";

const PDF_API = env.pdfApiUrl;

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

  return { exportStats, getStatsPdfBlob, exportAttendances, exportSessions };
}
