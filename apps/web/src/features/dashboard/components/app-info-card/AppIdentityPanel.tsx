import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import { ArrowIcon } from "./AppInfoIcons";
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
    { label: t("appInfo.author"), value: "Tapiz Labs" },
  ];

  return (
    <div className="bg-ink-200 p-4 flex flex-col gap-4">
      <div className="flex items-center gap-3 pb-4 border-b border-border">
        <EcosystemLogoMark variant="lms" size={36} tone="mono" className="shrink-0 text-txt-1" />
        <div className="min-w-0">
          <div className="font-display font-bold text-sm text-txt-1 leading-tight">Tapiz LMS</div>
          <div className="text-[11px] text-txt-4 leading-snug mt-0.5">
            {t("appInfo.appDesc").split("\n").map((line, index) => (
              <span key={`${line}-${index}`}>{line}{index === 0 && <br />}</span>
            ))}
          </div>
        </div>
        <span className="ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold text-primary-300 border border-primary-300/30 bg-primary-300/8">
          RELEASE
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        {infoRows.map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between py-1.5 border-b border-border last:border-b-0">
            <span className="text-[11px] text-txt-4">{label}</span>
            <span className="text-[11px] text-txt-2 font-semibold">{value}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-1.5 mt-auto">
        {APP_INFO_LINKS.map(({ key, to }) => (
          <Link
            key={to}
            to={to}
            className="rounded-sm group flex items-center justify-between px-3 py-2 bg-ink-300 border border-border hover:border-border-hi hover:bg-ink-400 transition-colors no-underline"
          >
            <span className="text-[12px] text-txt-2 group-hover:text-txt-1 transition-colors">{t(`appInfo.${key}`)}</span>
            <span className="text-txt-4 group-hover:text-primary-300 group-hover:translate-x-0.5 transition-all">
              <ArrowIcon />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

