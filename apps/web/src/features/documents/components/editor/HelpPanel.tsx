import { useTranslation } from "react-i18next";
import { DocsLogoMark } from "../DocsLogoMark";
import { APP_VERSION } from "../../../dashboard/components/app-info-card/constants";

function InfoRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <div className={`flex items-center justify-between py-3 ${last ? "" : "border-b border-border"}`}>
      <span className="text-xs text-txt-3">{label}</span>
      <span className="text-sm font-semibold text-txt-1">{value}</span>
    </div>
  );
}

export function HelpPanel() {
  const { t } = useTranslation("documents");
  return (
    <div className="h-full overflow-auto bg-ink-200 px-6 py-8">
      <div className="mx-auto w-full max-w-5xl">
        {/* Hero */}
        <div
          className="relative overflow-hidden rounded-md border border-border-hi px-8 py-8"
          style={{
            background: "linear-gradient(135deg, color-mix(in srgb, var(--color-primary-300) 10%, var(--color-ink-100)) 0%, var(--color-ink-100) 60%)",
          }}
        >
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full"
            style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-primary-300) 22%, transparent) 0%, transparent 70%)" }}
          />
          <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-border-hi bg-ink-000 text-txt-1">
              <DocsLogoMark size={36} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold text-txt-1">{t("help.appName")}</h2>
                <span className="inline-flex items-center rounded-full border border-primary-500 px-2 py-0.5 text-[11px] font-bold text-primary-500">
                  {t("help.docsBadge")}
                </span>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-txt-2">
                {t("help.description")}
              </p>
              <span className="mt-3 inline-flex rounded-md border border-border-hi bg-ink-000 px-3 py-1 text-xs font-bold text-primary-500">
                {t("help.release", { version: "1.0.2", core: APP_VERSION })}
              </span>
            </div>
          </div>
        </div>

        {/* Details + narrative */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="rounded-md border border-border-hi bg-ink-100 p-5">
            <div className="mb-3 text-[11px] font-semibold text-txt-3">
              {t("help.detailsTitle")}
            </div>
            <InfoRow label={t("help.versionLabel")} value="v1.0.2" />
            <InfoRow label={t("help.environmentLabel")} value={t("help.environmentValue")} />
            <InfoRow label={t("help.platformLabel")} value={t("help.platformValue")} />
            <InfoRow label={t("help.authorLabel")} value="Tapiz Labs" />
            <InfoRow label={t("help.updatedLabel")} value={t("help.updatedValue")} last />
          </div>

          <div className="flex flex-col gap-6">
            <div className="rounded-md border border-border-hi bg-ink-100 p-5">
              <div className="mb-1.5 text-sm font-semibold text-txt-1">{t("help.aboutTitle")}</div>
              <div className="text-sm leading-7 text-txt-2">{t("help.aboutBody")}</div>
            </div>
            <div className="rounded-md border border-border-hi bg-ink-100 p-5">
              <div className="mb-1.5 text-sm font-semibold text-txt-1">{t("help.releaseTitle")}</div>
              <div className="text-sm leading-7 text-txt-2">{t("help.releaseBody")}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
