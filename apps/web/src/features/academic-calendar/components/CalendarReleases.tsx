import { Button, Clock, Panel, Trash } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { formatDateTime } from "../../../utils/date";
import type { ReleaseCalendarEntry } from "../types";

interface CalendarReleasesProps {
  releases: ReleaseCalendarEntry[];
  canManage: boolean;
  onRemove: (release: ReleaseCalendarEntry) => void;
}

/** Content that will publish itself at a set time. */
export function CalendarReleases({ releases, canManage, onRemove }: CalendarReleasesProps) {
  const { t } = useNamespace("common");
  return (
    <Panel title={t("academicCalendar.releases")} icon={<Clock size={16} />} count={releases.length}>
      <ul>
        {releases.map((release) => (
          <li key={release.id} className="flex items-center justify-between gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-txt-1">{release.title}</span>
              <span className="block text-xs text-txt-3">
                {t(`academicCalendar.contentTypes.${release.contentType}`)} · {formatDateTime(release.releaseAt)}
              </span>
            </span>
            {canManage && <Button size="xs" variant="ghost" icon={<Trash size={13} />} aria-label={`${t("common.remove")}: ${release.title}`} onClick={() => onRemove(release)} />}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
