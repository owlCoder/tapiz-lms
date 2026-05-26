import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Info } from "../../../../shared/components/icons";
import { ExternalIcon } from "./AppInfoIcons";
import { StatusDot } from "./StatusDot";
import type { AppInfoHeaderProps } from "./types";

export function AppInfoHeader({ allOk, anyDown, overallConfig, overallStatus, status }: AppInfoHeaderProps) {
  const { t } = useTranslation("dashboard");

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-ink-300">
      <div className="flex items-center gap-2.5">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
          <Info size={16} />
        </div>
        <span className="font-mono text-[10.5px] tracking-[.16em] uppercase font-semibold text-txt-2">Tapiz LMS</span>
      </div>
      <Link
        to="/status"
        className={`flex items-center gap-1.5 font-mono text-[10px] tracking-[.08em] uppercase transition-colors hover:text-primary-300 ${overallConfig.color}`}
      >
        <StatusDot status={overallStatus} dot={overallConfig.dot} animate />
        {status ? (allOk ? t("appInfo.allOk") : anyDown ? t("appInfo.incident") : t("appInfo.degraded")) : t("appInfo.statusLabel")}
        <ExternalIcon />
      </Link>
    </div>
  );
}
