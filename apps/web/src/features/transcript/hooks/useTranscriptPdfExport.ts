import { useState } from "react";
import { env } from "../../../lib/env";
import { fetchAndDownloadExport } from "../../../lib/exportApi";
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
      await fetchAndDownloadExport(
        `${env.pdfApiUrl}/api/pdf/transcript`,
        {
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
        },
        `transcript_${new Date().toISOString().slice(0, 10)}.pdf`,
      );
    } finally {
      setExporting(false);
    }
  };

  return { exportTranscript, exporting };
}
