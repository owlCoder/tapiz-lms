import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { deckService } from "@stative/sdk/decks";
import { useToast } from "../../../shared/hooks/useToast";
import { useStorageErrorText } from "../../../shared/hooks/useStorageErrorText";
import { DeckExportBlockedError, exportDeckPdf } from "../components/canvas/exportDeckPdf";

interface UseDeckPdfExportResult {
  exportPdf: () => Promise<void>;
  isExporting: boolean;
  /** Portable `.tapizdeck` download: slides plus their images, re-importable anywhere. */
  exportArchive: () => Promise<void>;
  isExportingArchive: boolean;
}

/**
 * Client-side raster export, not a server round-trip and not `window.print()` (same rationale as
 * Tapiz Docs — see `DocumentEditor.tsx`'s `onDownloadPdf`): the print dialog cannot produce a
 * one-click download or suppress the browser's own header/footer/margin chrome. The old
 * `deckService.downloadPdf` path went through `services/pdf`'s jsPDF generator, which drew a
 * placeholder box for every image instead of the real image (`drawImagePlaceholder` in
 * `deck.generator.ts`) and is now retired for this feature.
 *
 * `DeckPrintLayer` renders every slide (unlike the live editor, which only mounts the active one) as
 * `.tapiz-deck-print-page` nodes, always portaled onto `document.body` off-screen — so they are
 * already in the DOM to query and rasterize at export time, no toggle needed.
 */
export function useDeckPdfExport(deckId: number | null, title: string): UseDeckPdfExportResult {
  const { t } = useTranslation("slides");
  const { showToast } = useToast();
  const storageErrorText = useStorageErrorText();
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingArchive, setIsExportingArchive] = useState(false);

  const exportPdf = useCallback(async () => {
    if (deckId == null || isExporting) return;
    setIsExporting(true);
    try {
      const pageEls = Array.from(document.querySelectorAll<HTMLElement>(".tapiz-deck-print-page"));
      await exportDeckPdf(pageEls, `${title || t("untitled")}.pdf`);
    } catch (error) {
      showToast(
        error instanceof DeckExportBlockedError ? t("export.blockedByBrowser") : t("export.error"),
        false,
      );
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
    } catch (error) {
      showToast(await storageErrorText(error, t("export.archiveError")), false);
    } finally {
      setIsExportingArchive(false);
    }
  }, [deckId, isExportingArchive, showToast, t, title, storageErrorText]);

  return { exportPdf, isExporting, exportArchive, isExportingArchive };
}
