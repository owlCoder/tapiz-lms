import { useTranslation } from "react-i18next";
import { Info } from "@tapizlabs/ui";
import { ExternalIcon } from "./AppInfoIcons";
import type { AppInfoHeaderProps } from "./types";

export function AppInfoHeader({ healthy, overallConfig }: AppInfoHeaderProps) {
  const { t } = useTranslation("dashboard");

  return (
    <div className="flex items-center justify-between border-b border-border/70 bg-ink-300/35 px-5 py-4">
      <div className="flex items-center gap-2.5">
        <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1">
          <Info size={16} />
        </div>
        <span className="text-2xs font-semibold text-txt-2">Tapiz LMS</span>
      </div>
      <a
        href="https://status.tapiz.site"
        target="_blank"
        rel="noopener noreferrer"
        className={`flex items-center gap-1.5 text-2xs font-semibold transition-colors hover:text-primary-300 ${overallConfig.color}`}
      >
        <span
          className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${overallConfig.dot}${healthy ? " animate-pulse" : ""}`}
        />
        {healthy ? t("appInfo.allOk") : t("appInfo.incident")}
        <ExternalIcon />
      </a>
    </div>
  );
}
