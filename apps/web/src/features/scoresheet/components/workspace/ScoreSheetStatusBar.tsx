import { InfoBanner } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

interface ScoreSheetStatusBarProps {
  isLocked: boolean;
  filterActive: boolean;
}

export function ScoreSheetStatusBar({ isLocked, filterActive }: ScoreSheetStatusBarProps) {
  const { t } = useNamespace("scoresheet");
  if (!isLocked && !filterActive) return null;

  return (
    <div role="status" className="scoresheet-status-bar grid shrink-0 gap-1.5 border-b border-border/45 px-3 py-1.5 md:grid-cols-2">
      {isLocked && <InfoBanner text={t("lockedBanner")} variant="lock" />}
      {filterActive && <InfoBanner text={t("filter.activeModeBanner")} variant="info" />}
    </div>
  );
}
