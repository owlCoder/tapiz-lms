import { useNavigate } from "react-router-dom";
import { Bell, Button, Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { dateLocale } from "../../../utils/date";
import { notificationTargetPath } from "../../../models/notifications/notificationTarget";
import { useNotifications } from "../../dashboard/hooks/useNotifications";
import { Panel, PanelEmpty } from "./Panel";

const SHOWN = 4;

export function NewsCard() {
  const { t } = useNamespace("dashboard");
  const navigate = useNavigate();
  const { notifications, unreadCount, loading, markAllRead } = useNotifications(true);

  return (
    <Panel
      title={t("studentHome.news")}
      icon={<Bell size={17} />}
      action={
        unreadCount > 0 ? (
          <Button variant="secondary" size="sm" icon={<Check size={14} />} onClick={() => void markAllRead()}>
            {t("studentHome.markRead")}
          </Button>
        ) : undefined
      }
    >
      {notifications.length === 0 ? (
        <PanelEmpty>{loading ? "…" : t("studentHome.newsEmpty")}</PanelEmpty>
      ) : (
        <ul className="home-rows">
          {notifications.slice(0, SHOWN).map((entry) => {
            const path = notificationTargetPath(entry);
            const body = (
              <>
                <span className={`home-news-icon ${entry.isRead ? "" : "is-unread"}`} aria-hidden="true">
                  <Bell size={16} />
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="home-row__title is-wrapping">{entry.message}</span>
                  <span className="home-row__meta">
                    {[entry.subject?.name, new Date(entry.createdAt).toLocaleString(dateLocale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </>
            );
            return (
              <li key={entry.id}>
                {path ? (
                  <button type="button" className="home-row__link" onClick={() => navigate(path)}>
                    {body}
                  </button>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
