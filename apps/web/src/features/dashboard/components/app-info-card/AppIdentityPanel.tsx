import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import { ArrowIcon } from "./AppInfoIcons";
import { BRAND } from "../../../../config/brand";
import { PoweredBy } from "../../../../shared/components/ui/PoweredBy";
import type { AppIdentityPanelProps } from "./types";

const APP_INFO_LINKS = [
  { key: "changelog", to: "/changelog" },
  { key: "statusSystem", to: "/status" },
];

export function AppIdentityPanel({ version }: AppIdentityPanelProps) {
  const { t } = useTranslation("dashboard");
  const infoRows = [
    { label: t("appInfo.version"), value: `v${version}` },
    { label: t("appInfo.environment"), value: "Production" },
    { label: t("appInfo.author"), value: BRAND.company },
  ];

  return (
    <div className="flex flex-col gap-5 bg-ink-200 p-5">
      <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-ink-300/25 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-border/70 bg-ink-200">
          <EcosystemLogoMark variant="lms" size={32} tone="mono" className="text-txt-1" />
        </span>
        <div className="min-w-0">
          <div className="font-display font-bold text-sm text-txt-1 leading-tight">Tapiz LMS</div>
          <div className="text-2xs text-txt-4 leading-snug mt-0.5">
            {t("appInfo.appDesc").split("\n").map((line, index) => (
              <span key={`${line}-${index}`}>{line}{index === 0 && <br />}</span>
            ))}
          </div>
        </div>
        <span className="ml-auto shrink-0 rounded-full px-2 py-0.5 text-2xs font-semibold text-txt-1 border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft)">
          RELEASE
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {infoRows.map(({ label, value }) => (
          <div key={label} className="rounded-lg border border-border/60 bg-ink-300/20 px-3 py-2.5">
            <span className="block text-3xs font-medium text-txt-4">{label}</span>
            <span className="mt-1 block text-xs font-semibold text-txt-2">{value}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {APP_INFO_LINKS.map(({ key, to }) => (
          <Link
            key={to}
            to={to}
            className="group flex items-center justify-between rounded-lg border border-border/60 bg-ink-300/30 px-3.5 py-3 transition-colors hover:border-border-hi hover:bg-ink-300/70 no-underline"
          >
            <span className="text-xs text-txt-2 group-hover:text-txt-1 transition-colors">{t(`appInfo.${key}`)}</span>
            <span className="text-txt-4 group-hover:text-txt-1 group-hover:translate-x-0.5 transition-all">
              <ArrowIcon />
            </span>
          </Link>
        ))}
      </div>

      <div className="flex justify-center text-xs text-txt-2">
        <PoweredBy />
      </div>
    </div>
  );
}
