import { useTranslation } from "react-i18next";
import { TagBadge } from "./TagBadge";
import { TypeBadge } from "./TypeBadge";
import type { ReleaseCardProps } from "./types";
import { formatChangelogDate } from "./utils";

export function ReleaseCard({ release, index }: ReleaseCardProps) {
  const { t, i18n } = useTranslation(["misc", "changelog"]);

  return (
    <article className={`ip-release${index === 0 ? " is-latest" : ""}`}>
      <header className="ip-release-head">
        <div className="ip-release-title">
          <h2 className="ip-release-version">v{release.version}</h2>
          <TagBadge label={t(`misc:changelog.tags.${release.tag}`, { defaultValue: release.tag })} />
        </div>
        <time className="ip-release-date" dateTime={release.date}>
          {formatChangelogDate(release.date, i18n.language)}
        </time>
      </header>

      <ul className="ip-release-changes">
        {release.changes.map((change) => (
          <li key={`${release.version}-${change.key}`} className="ip-change">
            <TypeBadge type={change.type} label={t(`misc:changelog.badges.${change.type}`, { defaultValue: change.type })} />
            <span>{t(`changelog:${change.key}`, { defaultValue: change.key })}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
