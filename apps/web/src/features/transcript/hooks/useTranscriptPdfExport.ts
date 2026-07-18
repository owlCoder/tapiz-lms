import { useState } from "react";
import { env } from "../../../lib/env";
import type { TranscriptSubjectRow } from "../models";

interface TranscriptExportStudent {
  name: string;
  indexNumber?: string;
}

export function useTranscriptPdfExport() {
  const [exporting, setExporting] = useState(false);

  const exportTranscript = async (student: TranscriptExportStudent, rows: TranscriptSubjectRow[]) => {
    setExporting(true);
    try {
      const response = await fetch(`${env.pdfApiUrl}/api/pdf/transcript`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student,
          subjects: rows.map((r) => ({
            subjectName: r.subjectName,
            subjectCode: r.subjectCode,
            sheetCount: r.sheetCount,
            attendedAllTime: r.attendedAllTime,
            totalSessionsAllTime: r.totalSessionsAllTime,
            examsRegistered: r.exams.registered,
            examsPassed: r.exams.passed,
            examsUpcoming: r.exams.upcoming,
          })),
        }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `transcript_${new Date().toISOString().slice(0, 10)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return { exportTranscript, exporting };
}
