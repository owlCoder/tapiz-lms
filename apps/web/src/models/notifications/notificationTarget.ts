import type { AppNotification } from "./AppNotification";

export interface NotificationTargetFocus {
  type: "grade" | "assignment" | "office_hour" | "exam";
  id: number;
  subjectId: number | null;
}

/** Parses only the four known query keys produced by `notificationTargetPath`. */
export function notificationTargetFocus(search: URLSearchParams): NotificationTargetFocus | null {
  const candidates: Array<[NotificationTargetFocus["type"], string]> = [
    ["grade", "sheetId"],
    ["assignment", "activityId"],
    ["office_hour", "officeHoursSlotId"],
    ["exam", "examId"],
  ];
  const found = candidates.find(([, key]) => search.has(key));
  if (!found) return null;
  const id = Number(search.get(found[1]));
  const subjectRaw = search.get("subjectId");
  const subjectId = subjectRaw === null ? null : Number(subjectRaw);
  if (!Number.isSafeInteger(id) || id <= 0 || (subjectId !== null && (!Number.isSafeInteger(subjectId) || subjectId <= 0))) return null;
  return { type: found[0], id, subjectId };
}

/** Maps API entity references to known student routes. Never accepts a URL from the API. */
export function notificationTargetPath(notification: Pick<AppNotification, "subject" | "target">): string | null {
  if (!notification.target) return null;
  const subject = notification.subject?.id ? `&subjectId=${notification.subject.id}` : "";
  switch (notification.target.type) {
    case "grade": return `/dashboard/grades?sheetId=${notification.target.id}${subject}`;
    case "assignment": return `/dashboard?activityId=${notification.target.id}${subject}`;
    case "office_hour": return `/dashboard?officeHoursSlotId=${notification.target.id}${subject}`;
    case "exam": return `/dashboard?examId=${notification.target.id}${subject}`;
  }
}
