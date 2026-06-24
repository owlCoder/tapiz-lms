import { useTranslation } from "react-i18next";
import { Info } from "@tapizlabs/ui";
import { ExternalIcon } from "./AppInfoIcons";
import type { AppInfoHeaderProps } from "./types";

export function AppInfoHeader({ healthy, overallConfig }: AppInfoHeaderProps) {
  const { t } = useTranslation("dashboard");

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-ink-300">
      <div className="flex items-center gap-2.5">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
          <Info size={16} />
        </div>
        <span className="font-mono text-[10.5px] tracking-[.16em] uppercase font-semibold text-txt-2">Tapiz LMS</span>
      </div>
      <a
        href="https://status.tapiz.site"
        target="_blank"
        rel="noopener noreferrer"
        className={`flex items-center gap-1.5 font-mono text-[10px] tracking-[.08em] uppercase transition-colors hover:text-primary-300 ${overallConfig.color}`}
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
