import { Link } from "react-router-dom";
import { Bell, ListRow } from "@tapizlabs/ui";
import type { AppNotification } from "../../../models/notifications/AppNotification";
import { notificationTargetPath } from "../../../models/notifications/notificationTarget";
import { dateLocale } from "../../../utils/date";

/** One notification; the whole line opens what it is about, when it is about something. */
export function NewsRow({ entry }: { entry: AppNotification }) {
  const path = notificationTargetPath(entry);
  const message = <span className="line-clamp-2 whitespace-normal">{entry.message}</span>;

  return (
    <ListRow
      className={path ? "relative hover:bg-(--tapiz-bg-soft)" : ""}
      lead={
        <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-(--tapiz-radius-control) ${entry.isRead ? "bg-ink-300 text-txt-2" : "bg-(--tapiz-accent) text-(--tapiz-on-accent)"}`}>
          <Bell size={16} />
        </span>
      }
      title={path ? <Link to={path} className="after:absolute after:inset-0">{message}</Link> : message}
      detail={[entry.subject?.name, new Date(entry.createdAt).toLocaleString(dateLocale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })].filter(Boolean).join(" · ")}
    />
  );
}
