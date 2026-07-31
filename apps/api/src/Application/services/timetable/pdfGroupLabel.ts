import { ALL_GROUPS_MARKER } from "../../../Domain/services/timetable/ITimetableService";
import type { TimetableSessionType } from "../../../Domain/dto/timetable/TimetableDto";

/**
 * FTN's "Група-е" column holds bare numbers ("3" / "3,4"), not a group's full name — the heading
 * already says what the number means, and the column is narrow. Strips the common
 * "Grupa 3"/"Група 3"/"G3" prefix, keeping anything that isn't of that shape verbatim.
 */
export function groupNumber(name: string): string {
  const match = /^\s*(?:група|grupa|group|g)?\s*[-.]?\s*(\d+\p{L}?)\s*$/iu.exec(name);
  return match ? match[1] : name.trim();
}

export interface PdfGroupLabelInput {
  sessionType: TimetableSessionType;
  /** Free-text label; a merged session carries every seated group here ("Grupa 7, Grupa 8"). */
  groupLabel: string;
  /** Name of the structured group the entry links to, when it has one. */
  structuredGroupName?: string;
}

/**
 * The group column's text for one entry.
 *
 * A lecture is never split (Član 4.9/4.10), so it is always the whole cohort regardless of which
 * group row it links to — generated lectures point at the cohort group, whose *name* would
 * otherwise print in full ("ПР 2025/26 - 3. семестар (СВИ)"). Returns `ALL_GROUPS_MARKER` for that
 * case rather than a word, so the PDF service renders it in the requested locale.
 */
export function pdfGroupLabel({ sessionType, groupLabel, structuredGroupName }: PdfGroupLabelInput): string {
  if (sessionType === "lecture") return ALL_GROUPS_MARKER;
  // A merged session's label already names every group in the room, so it outranks the structured
  // group — which holds only the first of them.
  if (groupLabel.includes(",")) {
    return groupLabel.split(",").map((part) => groupNumber(part)).join(",");
  }
  if (structuredGroupName != null && structuredGroupName !== "") return groupNumber(structuredGroupName);
  return groupLabel !== "" ? groupNumber(groupLabel) : "";
}
