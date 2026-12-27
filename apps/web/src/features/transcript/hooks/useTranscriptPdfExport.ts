import { useState } from "react";
import { studentService } from "@tapizlabs/sdk/students";
import { useTranslation } from "react-i18next";
import { downloadBlob } from "../../../lib/exportApi";
import { useToast } from "../../../shared/hooks/useToast";

export function useTranscriptPdfExport() {
  const [exporting, setExporting] = useState(false);
  const { showToast } = useToast();
  const { t } = useTranslation("transcript");

  // The server fills in the rows: the browser only asks for the document.
  const exportTranscript = async () => {
    setExporting(true);
    try {
      const { data } = await studentService.getTranscriptPdf();
      downloadBlob(data, `transcript_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch {
      showToast(t("export.error"), false);
    } finally {
      setExporting(false);
    }
  };

  return { exportTranscript, exporting };
}
