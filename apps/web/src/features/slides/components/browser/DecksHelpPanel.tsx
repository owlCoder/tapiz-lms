import { useTranslation } from "react-i18next";
import { APP_VERSION } from "../../../dashboard/components/app-info-card/constants";
import { DecksLogoMark } from "./DecksLogoMark";

const DECKS_VERSION = "1.0.0";

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-border/45 bg-ink-100/45 px-3.5 py-3">
      <div className="mb-1 text-3xs font-semibold uppercase tracking-[0.08em] text-txt-4">{label}</div>
      <div className="truncate text-xs-plus font-semibold text-txt-1" title={value}>{value}</div>
    </div>
  );
}

function FeatureCard({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-ink-200/72 p-4">
      <div aria-hidden className="absolute -right-5 -top-5 size-14 rounded-full bg-(--tapiz-selected-soft)" />
      <div className="mb-2 text-3xs font-bold uppercase tracking-[0.1em] text-primary-300">{eyebrow}</div>
      <div className="mb-1.5 text-sm font-semibold text-txt-1">{title}</div>
      <div className="text-xs-plus leading-6 text-txt-3">{body}</div>
    </div>
  );
}

export function DecksHelpPanel() {
  const { t } = useTranslation("slides");

  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-3xl border border-(--tapiz-selected-border) bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-primary-300)_11%,var(--color-ink-200)),var(--color-ink-200)_68%)] p-5">
        <div aria-hidden className="absolute -right-14 -top-16 size-44 rounded-full border border-(--tapiz-selected-border)" />
        <div aria-hidden className="absolute -bottom-20 right-10 size-36 rounded-full bg-(--tapiz-selected-soft) blur-2xl" />
        <div className="relative flex items-center gap-4.5">
          <div className="grid size-16 shrink-0 place-items-center rounded-[1.35rem] border border-(--tapiz-selected-border) bg-ink-100/55 text-txt-1 shadow-sm">
            <DecksLogoMark size={38} />
          </div>
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold tracking-tight text-txt-1">{t("about.appName")}</h2>
              <span className="rounded-full border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-2.5 py-1 text-3xs font-bold tracking-[0.08em] text-txt-1">
                {t("about.release", { version: DECKS_VERSION })}
              </span>
            </div>
            <p className="max-w-md text-xs-plus leading-relaxed text-txt-3">{t("about.description")}</p>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-border/55 bg-ink-200/72 p-4">
        <h3 className="mb-3 text-2xs font-bold uppercase tracking-[0.1em] text-txt-4">{t("about.detailsTitle")}</h3>
        <div className="grid grid-cols-2 gap-2">
        <InfoRow label={t("about.versionLabel")} value={`v${DECKS_VERSION}`} />
        <InfoRow label={t("about.coreLabel")} value={APP_VERSION} />
        <InfoRow label={t("about.editorLabel")} value={t("about.editorValue")} />
        <InfoRow label={t("about.platformLabel")} value="Tapiz LMS" />
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <FeatureCard
          eyebrow={t("about.badge")}
          title={t("about.aboutTitle")}
          body={t("about.aboutBody")}
        />
        <FeatureCard
          eyebrow={t("about.shortcutsBadge")}
          title={t("about.shortcutsTitle")}
          body={t("about.shortcutsBody")}
        />
      </div>
    </div>
  );
}
