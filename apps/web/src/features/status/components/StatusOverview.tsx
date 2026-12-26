import type { TFunction } from "i18next";
import { RefreshCw } from "@tapizlabs/ui";
import type { StatusView } from "../hooks/useStatusView";
import { useLanguage } from "../../../shared/hooks/useLanguage";
import { WeekStrip } from "../../../shared/components/ui/WeekStrip";

const LOCALES: Record<string, string> = { "sr-Cyrl": "sr-Cyrl-RS", hu: "hu-HU", fr: "fr-FR", en: "en-GB" };

export function StatusOverview({
  view,
  isError,
  isRefreshing,
  onRefresh,
  t,
}: {
  view: StatusView;
  isError: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  t: TFunction;
}) {
  const { language } = useLanguage();
  const locale = LOCALES[language] ?? "sr-Latn-RS";
  const { overall, affected, checkedAt } = view;

  const title = overall === "loading" ? t("status.loading") : t(`status.overall.${overall}`);
  const description = overall === "loading"
    ? t("status.checking")
    : isError
      ? t("status.apiUnavailableDescription")
      : overall === "unknown"
        ? t("status.staleDescription")
        : t(`status.overall.${overall}Description`);

  return (
    <div className={`st-overview is-${overall}`} aria-live="polite">
      <span className="st-eyebrow"><span className="st-beacon" aria-hidden="true" />{t("status.kicker")}</span>
      <h1>{title}</h1>
      <p className="st-overview-description">{description}</p>

      {affected.length > 0 && (
        <div className="st-affected">
          <span>{t("status.affected")}</span>
          <ul>
            {affected.map((key) => (
              <li key={key} className={`is-${view.component(key).status}`}>
                <span aria-hidden="true" />
                {t(`status.components.${key}.name`)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="st-overview-meta">
        <p>
          {checkedAt
            ? t("status.checkedAt", { value: checkedAt.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" }) })
            : t("status.checkedAtUnavailable")}
          <span className="st-meta-sep" aria-hidden="true">·</span>
          {t("status.autoRefresh")}
        </p>
        <button type="button" className="st-refresh" onClick={onRefresh} disabled={isRefreshing}>
          <RefreshCw size={15} aria-hidden="true" className={isRefreshing ? "animate-spin" : undefined} />
          {t("status.refresh")}
        </button>
      </div>
      <WeekStrip />
    </div>
  );
}
