import { useTranslation } from "react-i18next";
import { useChangelogReleases, type Release } from "../../../../pages/public/changelog";
import { TypeBadge } from "../../../../pages/public/changelog/TypeBadge";
import { TagBadge } from "../../../../pages/public/changelog/TagBadge";
import { formatChangelogDate } from "../../../../pages/public/changelog/utils";
import { useNamespace } from "../../../../i18n/useNamespace";
import { APP_VERSION } from "./constants";

function LatestRelease({ release }: { release: Release }) {
  const { t, i18n } = useTranslation(["misc", "changelog"]);
  const { t: ts } = useNamespace("settings");

  return (
    <div className="rounded-lg mb-5 border border-border-hi bg-ink-300 px-3.5 py-3 text-left">
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <span className="font-display text-[13px] font-bold text-txt-1">
          {ts("updates.latestRelease")} {APP_VERSION}
        </span>
        <TagBadge
          tag={release.tag}
          label={t(`misc:changelog.tags.${release.tag}`, { defaultValue: release.tag.toUpperCase() })}
        />
      </div>
      <div className="kicker mb-2.5 text-txt-4">
        {formatChangelogDate(release.date, i18n.language)}
      </div>
      <div className="kicker mb-1.5 text-txt-4">{ts("updates.whatsNew")}</div>
      <div className="flex flex-col gap-1.5">
        {release.changes.map((change) => (
          <div key={`${release.version}-${change.key}`} className="flex items-start gap-2">
            <TypeBadge
              type={change.type}
              label={t(`misc:changelog.badges.${change.type}`, { defaultValue: change.type.toUpperCase() })}
            />
            <span className="text-sm leading-relaxed text-txt-2">
              {t(`changelog:${change.key}`, { defaultValue: change.key })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function UpdateReleaseDetails() {
  const { t: ts } = useNamespace("settings");
  const { releases, loading } = useChangelogReleases();

  if (loading) {
    return (
      <div className="rounded-lg mb-5 border border-border bg-ink-300 px-3.5 py-3 text-left animate-pulse">
        <div className="h-3 w-32 rounded bg-ink-400 mb-2" />
        <div className="h-2.5 w-48 rounded bg-ink-400" />
      </div>
    );
  }

  const latest = releases[0];
  if (!latest) {
    return (
      <div className="rounded-lg mb-5 border border-border bg-ink-300 px-3.5 py-3 text-left">
        <span className="text-sm text-txt-4">{ts("updates.releaseUnavailable")}</span>
      </div>
    );
  }

  return <LatestRelease release={latest} />;
}
