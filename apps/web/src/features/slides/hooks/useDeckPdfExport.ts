import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { deckService } from "@tapizlabs/sdk/decks";
import { useToast } from "../../../shared/hooks/useToast";

interface UseDeckPdfExportResult {
  exportPdf: () => Promise<void>;
  isExporting: boolean;
}

/**
 * Triggers the deck PDF download. Rendering happens server-side, so the only client state worth
 * holding is "a request is in flight" — that keeps the button from queueing several exports of a
 * deck that can run to 200 slides.
 */
export function useDeckPdfExport(deckId: number | null, title: string): UseDeckPdfExportResult {
  const { t } = useTranslation("slides");
  const { showToast } = useToast();
  const [isExporting, setIsExporting] = useState(false);

  const exportPdf = useCallback(async () => {
    if (deckId == null || isExporting) return;
    setIsExporting(true);
    try {
      await deckService.downloadPdf(deckId, title);
      showToast(t("export.success"), true);
    } catch {
      showToast(t("export.error"), false);
    } finally {
      setIsExporting(false);
    }
  }, [deckId, isExporting, showToast, t, title]);

  return { exportPdf, isExporting };
}
