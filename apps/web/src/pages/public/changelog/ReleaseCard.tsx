import { useTranslation } from "react-i18next";
import { TagBadge } from "./TagBadge";
import { TypeBadge } from "./TypeBadge";
import type { ReleaseCardProps } from "./types";
import { formatChangelogDate } from "./utils";

export function ReleaseCard({ release, index }: ReleaseCardProps) {
  const { t, i18n } = useTranslation(["misc", "changelog"]);

  return (
    <article className={`log-release${index === 0 ? " is-latest" : ""}`}>
      <header>
        <h2>v{release.version}</h2>
        <time dateTime={release.date}>{formatChangelogDate(release.date, i18n.language)}</time>
        <TagBadge label={t(`misc:changelog.tags.${release.tag}`, { defaultValue: release.tag })} />
      </header>

      <ul>
        {release.changes.map((change) => (
          <li key={`${release.version}-${change.key}`}>
            <TypeBadge type={change.type} label={t(`misc:changelog.badges.${change.type}`, { defaultValue: change.type })} />
            <span>{t(`changelog:${change.key}`, { defaultValue: change.key })}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
