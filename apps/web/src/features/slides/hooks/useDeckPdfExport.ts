import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { deckService } from "@tapizlabs/sdk/decks";
import { useToast } from "../../../shared/hooks/useToast";

interface UseDeckPdfExportResult {
  exportPdf: () => Promise<void>;
  isExporting: boolean;
  /** Portable `.tapizdeck` download: slides plus their images, re-importable anywhere. */
  exportArchive: () => Promise<void>;
  isExportingArchive: boolean;
}

/**
 * Triggers the deck's server-side downloads (PDF and `.tapizdeck` archive). Both are rendered by the
 * API, so the only client state worth holding is "a request is in flight" — that keeps the buttons
 * from queueing several exports of a deck that can run to 200 slides.
 *
 * The two flags are separate rather than one shared `isExporting`: they are independent downloads,
 * and one running should not grey out the other.
 */
export function useDeckPdfExport(deckId: number | null, title: string): UseDeckPdfExportResult {
  const { t } = useTranslation("slides");
  const { showToast } = useToast();
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingArchive, setIsExportingArchive] = useState(false);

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

  const exportArchive = useCallback(async () => {
    if (deckId == null || isExportingArchive) return;
    setIsExportingArchive(true);
    try {
      await deckService.downloadArchive(deckId, title);
      showToast(t("export.archiveSuccess"), true);
    } catch {
      showToast(t("export.archiveError"), false);
    } finally {
      setIsExportingArchive(false);
    }
  }, [deckId, isExportingArchive, showToast, t, title]);

  return { exportPdf, isExporting, exportArchive, isExportingArchive };
}
