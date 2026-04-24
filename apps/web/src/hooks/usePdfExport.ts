// Hook that builds PDF blobs from attendance stats and triggers downloads.
import { useCallback } from "react";
import type { Attendance } from "../models/attendance/Attendance";
import { AttendanceStats, AttendanceMatrix } from "../models/attendance/AttendanceStats";
import { Subject } from "../models/subjects/Subject";
import { SessionExportRow } from "../models/sessions/SessionExportRow";

const PDF_API = import.meta.env.VITE_PDF_API_URL ?? "";

async function callPdfApiBlob(endpoint: string, payload: unknown): Promise<Blob> {
  const response = await fetch(`${PDF_API}/api/pdf/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? `HTTP ${response.status}`);
  }

  return await response.blob();
}

async function callPdfApi(endpoint: string, payload: unknown, filename: string) {
  const blob = await callPdfApiBlob(endpoint, payload);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function usePdfExport() {
  const exportStats = useCallback(async (
    stats: AttendanceStats,
    matrix: AttendanceMatrix | null,
    subject: Subject,
  ) => {
    try {
      const filename = `statistike_${subject.code}_${new Date().toISOString().slice(0, 10)}.pdf`;
      await callPdfApi("stats", { stats, matrix, subject }, filename);
    } catch {
      //
    }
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
    try {
      const filename = `prisustva_${subject.code}_${new Date().toISOString().slice(0, 10)}.pdf`;
      await callPdfApi("attendances", { attendances, subject }, filename);
    } catch {
      //
    }
  }, []);

  const exportSessions = useCallback(async (
    sessions: SessionExportRow[],
    subjectName: string,
  ) => {
    try {
      const slug = subjectName.toLowerCase().replace(/\s+/g, "_");
      const filename = `termini_${slug}_${new Date().toISOString().slice(0, 10)}.pdf`;
      await callPdfApi(
        "sessions",
        { subjectName, exportedAt: new Date().toISOString(), sessions },
        filename,
      );
    } catch {
      //
    }
  }, []);

  return { exportStats, getStatsPdfBlob, exportAttendances, exportSessions };
}
