import { useTranslation } from "react-i18next";
import { DocsLogoMark } from "../DocsLogoMark";
import { APP_VERSION } from "../../../dashboard/components/app-info-card/constants";

interface InfoRowProps {
  label: string;
  value: string;
}

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 rounded-xl border border-border/50 bg-ink-100/45 px-3.5 py-2.5">
      <span className="text-xs-plus font-medium text-txt-3">{label}</span>
      <span className="text-right text-xs-plus font-semibold text-txt-1">{value}</span>
    </div>
  );
}

export function HelpPanel() {
  const { t } = useTranslation("documents");

  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-2xl border border-primary-300/18 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-primary-300)_8%,var(--color-ink-200)),var(--color-ink-200))] p-5">
        <div aria-hidden className="absolute -right-10 -top-10 size-32 rounded-full border border-primary-300/10" />
        <div aria-hidden className="absolute -right-4 -top-4 size-20 rounded-full border border-primary-300/10" />
        <div className="relative flex items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-primary-300/22 bg-primary-300/9 text-txt-1">
            <DocsLogoMark size={28} tone="mono" />
          </div>
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-txt-1">{t("help.appName")}</h2>
              <span className="rounded-lg border border-primary-300/20 bg-primary-300/8 px-2 py-1 text-3xs font-bold tracking-widest text-primary-300">
                {t("help.release", { version: "1.0.2", core: APP_VERSION })}
              </span>
            </div>
            <p className="max-w-md text-xs-plus leading-relaxed text-txt-3">{t("help.description")}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-2 rounded-2xl border border-border/55 bg-ink-200/72 p-4 sm:p-5">
        <InfoRow label={t("help.versionLabel")} value="v1.0.2" />
        <InfoRow label={t("help.environmentLabel")} value={t("help.environmentValue")} />
        <InfoRow label={t("help.platformLabel")} value={t("help.platformValue")} />
        <InfoRow label={t("help.authorLabel")} value="Tapiz Labs" />
        <InfoRow label={t("help.updatedLabel")} value={t("help.updatedValue")} />
      </div>

      <div className="rounded-xl border border-border/55 bg-ink-200/72 p-4">
        <div className="mb-1.5 text-sm font-semibold text-txt-1">{t("help.aboutTitle")}</div>
        <div className="text-xs-plus leading-6 text-txt-3">{t("help.aboutBody")}</div>
      </div>
      <div className="rounded-xl border border-border/55 bg-ink-200/72 p-4">
        <div className="mb-1.5 text-sm font-semibold text-txt-1">{t("help.releaseTitle")}</div>
        <div className="text-xs-plus leading-6 text-txt-3">{t("help.releaseBody")}</div>
      </div>
    </div>
  );
}
