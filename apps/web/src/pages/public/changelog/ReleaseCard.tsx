import { useTranslation } from "react-i18next";
import { TagBadge } from "./TagBadge";
import { TypeBadge } from "./TypeBadge";
import type { ReleaseCardProps } from "./types";
import { formatChangelogDate } from "./utils";

export function ReleaseCard({ release, index }: ReleaseCardProps) {
  const { t, i18n } = useTranslation(["misc", "changelog"]);

  return (
    <div className="lp-changelog-release">
      <div className={`lp-changelog-release-dot${index === 0 ? " is-latest" : ""}`} />
      <div className="lp-legal-card lp-changelog-release-card">
        <div className="lp-changelog-release-head">
          <div className="lp-changelog-release-head-left">
            <span className="lp-changelog-release-version">v{release.version}</span>
            <TagBadge label={t(`misc:changelog.tags.${release.tag}`, { defaultValue: release.tag.toUpperCase() })} />
          </div>
          <span className="lp-changelog-release-date">
            {formatChangelogDate(release.date, i18n.language)}
          </span>
        </div>

        <div className="lp-changelog-release-changes">
          {release.changes.map((change) => (
            <div key={`${release.version}-${change.key}`} className="lp-changelog-change">
              <TypeBadge type={change.type} label={t(`misc:changelog.badges.${change.type}`, { defaultValue: change.type.toUpperCase() })} />
              <span>{t(`changelog:${change.key}`, { defaultValue: change.key })}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
