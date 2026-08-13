import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { RibbonGroup, ReviewCommand } from "./ToolbarPrimitives";

interface ReviewRibbonProps {
  onPresentFromBeginning: () => void;
  onPresentFromCurrent: () => void;
  onExportPdf: () => void;
  exportingPdf: boolean;
  onExportArchive: () => void;
  exportingArchive: boolean;
  locked: boolean;
  onToggleLock?: () => void;
  lockPending?: boolean;
}

export function ReviewRibbon({
  onPresentFromBeginning,
  onPresentFromCurrent,
  onExportPdf,
  exportingPdf,
  onExportArchive,
  exportingArchive,
  locked,
  onToggleLock,
  lockPending,
}: ReviewRibbonProps) {
  const { t } = useTranslation("slides");

  return (
    <>
      <RibbonGroup label={t("toolbar.startSlideShowGroup")} className="slides-review-command-group">
        <div className="slides-review-command-row">
          <ReviewCommand
            icon={<Icon.Presentation size={19} />}
            label={t("toolbar.presentBeginning")}
            description={t("toolbar.presentBeginningHint")}
            onClick={onPresentFromBeginning}
          />
          <ReviewCommand
            icon={<Icon.Play size={19} />}
            label={t("toolbar.presentCurrent")}
            description={t("toolbar.presentCurrentHint")}
            onClick={onPresentFromCurrent}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t("toolbar.exportGroup")} className="slides-review-command-group">
        <div className="slides-review-command-row">
          <ReviewCommand
            icon={exportingPdf
              ? <Icon.RefreshCw size={19} className="animate-spin" />
              : <Icon.Pdf size={19} />}
            label={exportingPdf ? t("toolbar.exportPdfBusy") : t("toolbar.exportPdf")}
            description={t("toolbar.exportPdfHint")}
            onClick={onExportPdf}
            disabled={exportingPdf}
          />
          <ReviewCommand
            icon={exportingArchive
              ? <Icon.RefreshCw size={19} className="animate-spin" />
              : <Icon.Download size={19} />}
            label={exportingArchive ? t("toolbar.exportArchiveBusy") : t("toolbar.exportArchive")}
            description={t("toolbar.exportArchiveHint")}
            onClick={onExportArchive}
            disabled={exportingArchive}
          />
        </div>
      </RibbonGroup>

      {/* Owner-only: `onToggleLock` is simply absent for shares, so no control renders. */}
      {onToggleLock ? (
        <RibbonGroup label={t("toolbar.protectGroup")}>
          <ReviewCommand
            /* Shows the action, not the state: an open padlock when clicking
               would unlock, a closed one when clicking would lock. */
            icon={lockPending
              ? <Icon.RefreshCw size={19} className="animate-spin" />
              : locked
                ? <Icon.Unlock size={19} className="text-primary-300" />
                : <Icon.Lock size={19} />}
            label={locked ? t("lock.unlockAction") : t("lock.lockAction")}
            description={locked ? t("lock.unlockHint") : t("lock.lockHint")}
            onClick={onToggleLock}
            disabled={lockPending}
          />
        </RibbonGroup>
      ) : null}
    </>
  );
}
