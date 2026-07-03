// Hook encapsulating PDF export and print logic for the analytics page.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { usePdfExport } from "./usePdfExport";
import { useToast } from "../../../shared/hooks/useToast";
import type { AttendanceStats, AttendanceMatrix } from "../../../shared/models/AttendanceStats";
import type { Subject } from "../../../shared/models/Subject";

export function usePdfActions() {
  const { t } = useTranslation("analytics");
  const [exporting, setExporting] = useState(false);
  const [printing, setPrinting]   = useState(false);
  const { exportStats, getStatsPdfBlob } = usePdfExport();
  const { showToast } = useToast();

  const handleExportPdf = async (
    statsRaw: AttendanceStats,
    matrixRaw: AttendanceMatrix | null,
    selectedSubject: Subject,
  ) => {
    setExporting(true);
    try {
      await exportStats(statsRaw, matrixRaw, selectedSubject);
    } catch {
      showToast(t("pdfExport.error"), false);
    } finally {
      setExporting(false);
    }
  };

  const handlePrintPdf = async (
    statsRaw: AttendanceStats,
    matrixRaw: AttendanceMatrix | null,
    selectedSubject: Subject,
  ) => {
    setPrinting(true);
    let iframe: HTMLIFrameElement | null = null;
    let url = "";
    try {
      const pdfBlob = await getStatsPdfBlob(statsRaw, matrixRaw, selectedSubject);
      url = URL.createObjectURL(pdfBlob);
      iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.src = url;
      document.body.appendChild(iframe);
      iframe.onload = () => {
        iframe?.contentWindow?.print();
        const checkClosed = setInterval(() => {
          if (!iframe?.contentWindow || iframe.contentWindow.closed) {
            clearInterval(checkClosed);
            document.body.removeChild(iframe!);
            URL.revokeObjectURL(url);
            setPrinting(false);
          }
        }, 500);
        setTimeout(() => {
          clearInterval(checkClosed);
          if (iframe && document.body.contains(iframe)) {
            document.body.removeChild(iframe);
            URL.revokeObjectURL(url);
            setPrinting(false);
          }
        }, 15000);
      };
    } catch {
      showToast(t("pdfExport.printError"), false);
      setPrinting(false);
      if (url) URL.revokeObjectURL(url);
      if (iframe && document.body.contains(iframe)) document.body.removeChild(iframe);
    } finally {
      setExporting(false);
    }
  };

  return { exporting, printing, handleExportPdf, handlePrintPdf };
}
