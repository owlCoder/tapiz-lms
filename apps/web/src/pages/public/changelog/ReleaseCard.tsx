import { useTranslation } from "react-i18next";
import { TagBadge } from "./TagBadge";
import { TypeBadge } from "./TypeBadge";
import type { ReleaseCardProps } from "./types";
import { formatChangelogDate } from "./utils";

export function ReleaseCard({ release, index }: ReleaseCardProps) {
  const { t, i18n } = useTranslation(["misc", "changelog"]);

  return (
    <div className="sm:pl-10 relative">
      <div
        className={`hidden sm:block absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-border z-1 ${
          index === 0 ? "bg-primary-300" : "bg-ink-400"
        }`}
      />
      <div className="rounded-lg border border-border bg-ink-200 overflow-hidden">
        <div className={`flex items-center justify-between px-5 py-4 gap-4 flex-wrap border-b border-border ${
          index === 0 ? "bg-primary-300/4" : "bg-ink-300"
        }`}
        >
          <div className="flex items-center gap-3">
            <span className="font-display font-black text-base text-txt-1">v{release.version}</span>
            <TagBadge tag={release.tag} label={t(`misc:changelog.tags.${release.tag}`, { defaultValue: release.tag.toUpperCase() })} />
          </div>
          <span className="text-[12px] text-txt-4">
            {formatChangelogDate(release.date, i18n.language)}
          </span>
        </div>

        <div className="p-5 flex flex-col gap-2.5">
          {release.changes.map((change) => (
            <div key={`${release.version}-${change.key}`} className="flex items-start gap-3">
              <TypeBadge type={change.type} label={t(`misc:changelog.badges.${change.type}`, { defaultValue: change.type.toUpperCase() })} />
              <span className="text-sm leading-snug text-txt-2">{t(`changelog:${change.key}`, { defaultValue: change.key })}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
