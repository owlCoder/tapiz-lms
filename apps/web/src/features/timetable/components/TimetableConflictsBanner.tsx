import { useTranslation } from "react-i18next";
import { Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { TimetableConflict } from "../timetableConflicts";

interface TimetableConflictsBannerProps {
  conflicts: TimetableConflict[];
  /** Resolvers for the clashing resource's display name, supplied by the page. */
  roomName: (id: number | null) => string;
  instructorName: (id: number) => string;
}

/**
 * Summary of every clash in the currently-selected version. Rendered above the schedule rather than
 * only as per-entry marks: a conflict between two entries on different days of the grid is easy to
 * miss when the highlight is the only signal, and an FM publishing a draft needs one place that
 * says whether it is clean.
 */
export function TimetableConflictsBanner({ conflicts, roomName, instructorName }: TimetableConflictsBannerProps) {
  const { t } = useTranslation("timetable");
  if (conflicts.length === 0) return null;

  const describe = (conflict: TimetableConflict): string => {
    if (conflict.kind === "room") return t("conflicts.room", { name: roomName(conflict.resourceId) });
    if (conflict.kind === "instructor") return t("conflicts.instructor", { name: instructorName(conflict.resourceId) });
    return t("conflicts.group", { id: conflict.resourceId });
  };

  // The same pair can clash on several resources at once (room AND instructor); each is listed, but
  // identical lines are collapsed so one double-booked pair does not fill the panel.
  const lines = [...new Set(conflicts.map(describe))];

  return (
    <Surface radius="xl" padding="sm" className="border-warn/40 bg-warn/5">
      <div className="flex items-start gap-2.5">
        <Icon.WarningTriangle size={16} className="mt-0.5 shrink-0 text-warn" />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold text-txt-1">
            {t("conflicts.title", { count: conflicts.length })}
          </p>
          <ul className="list-inside list-disc space-y-0.5 text-xs text-txt-2">
            {lines.map((line) => <li key={line}>{line}</li>)}
          </ul>
          <p className="text-xs text-txt-3">{t("conflicts.hint")}</p>
        </div>
      </div>
    </Surface>
  );
}
