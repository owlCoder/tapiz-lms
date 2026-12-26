import { useTranslation } from "react-i18next";
import type { Release } from "./types";
import { formatChangelogDate } from "./utils";

const TYPES = ["new", "improved", "fix"] as const;

/** The newest release at a glance: version, date and how many changes of each type. */
export function LatestRelease({ release }: { release: Release }) {
  const { t, i18n } = useTranslation("misc");

  return (
    <div className="log-latest">
      <p>{t("changelog.latest")}</p>
      <strong>v{release.version}</strong>
      <time dateTime={release.date}>{formatChangelogDate(release.date, i18n.language)}</time>
      <dl className="site-facts is-three" aria-label={t("changelog.byType")}>
        {TYPES.map((type) => (
          <div key={type}>
            <dt>{t(`changelog.badges.${type}`)}</dt>
            <dd>{release.changes.filter((change) => change.type === type).length}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
