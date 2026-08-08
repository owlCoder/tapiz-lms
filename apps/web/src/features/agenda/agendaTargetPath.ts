import type { AgendaItemDto } from "@tapizlabs/sdk/contracts";

const positiveId = (value: number | null): number | null => value !== null && Number.isSafeInteger(value) && value > 0 ? value : null;

/** Maps only API-owned agenda entity references to routes consumed by student pages. */
export function agendaTargetPath(item: AgendaItemDto): string {
  const entityId = positiveId(item.target.entityId);
  const subjectId = positiveId(item.target.subjectId);
  if (!entityId) return "/dashboard/agenda";
  if (item.target.type === "quiz") return `/dashboard/quiz/${entityId}`;
  if (item.target.type === "lecture" || item.target.type === "timetable") return `/dashboard/agenda?item=${encodeURIComponent(item.id)}`;
  const targetByType = {
    practical: ["practical", "activityId"], form: ["forms", "formId"], exam: ["exams", "examId"], office_hours: ["officeHours", "officeHoursSlotId"],
  } as const;
  const target = targetByType[item.target.type as keyof typeof targetByType];
  return subjectId && target ? `/dashboard?subjectId=${subjectId}&tab=${target[0]}&${target[1]}=${entityId}` : "/dashboard/agenda";
}

export type AgendaDashboardFocus = { subjectId: number; tab: "practical" | "forms" | "exams" | "officeHours"; activityId?: number; formId?: number; examId?: number; officeHoursSlotId?: number };

/** Accepts only the typed positive IDs emitted by `agendaTargetPath`. */
export function agendaDashboardFocus(search: URLSearchParams): AgendaDashboardFocus | null {
  const subjectId = Number(search.get("subjectId"));
  const tab = search.get("tab");
  if (!Number.isSafeInteger(subjectId) || subjectId <= 0 || !["practical", "forms", "exams", "officeHours"].includes(tab ?? "")) return null;
  const keyByTab = { practical: "activityId", forms: "formId", exams: "examId", officeHours: "officeHoursSlotId" } as const;
  const key = keyByTab[tab as keyof typeof keyByTab]; const id = Number(search.get(key));
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return { subjectId, tab: tab as AgendaDashboardFocus["tab"], [key]: id };
}
