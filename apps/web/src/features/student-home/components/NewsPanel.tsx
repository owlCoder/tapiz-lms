import { Bell, Button, Check, Panel, EmptyState } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useNotifications } from "../../dashboard/hooks/useNotifications";
import { NewsRow } from "./NewsRow";

const SHOWN = 4;

/** The newest notifications of the student. */
export function NewsPanel() {
  const { t } = useNamespace("dashboard");
  const { notifications, unreadCount, loading, markAllRead } = useNotifications(true);

  return (
    <Panel
      title={t("studentHome.news")}
      icon={<Bell size={17} />}
      count={unreadCount}
      action={
        unreadCount > 0 ? (
          <Button variant="secondary" size="sm" icon={<Check size={14} />} onClick={() => void markAllRead()}>
            {t("studentHome.markRead")}
          </Button>
        ) : undefined
      }
    >
      {notifications.length === 0 ? (
        loading ? (
          <p className="border-t border-(--tapiz-card-border) px-4 py-6 text-sm text-txt-3">…</p>
        ) : (
          <EmptyState surface={false} size="compact" className="border-t border-(--tapiz-card-border)" icon={<Bell />} title={t("studentHome.newsEmpty")} description={t("studentHome.newsEmptyHint")} />
        )
      ) : (
        <ul>
          {notifications.slice(0, SHOWN).map((entry) => <NewsRow key={entry.id} entry={entry} />)}
        </ul>
      )}
    </Panel>
  );
}
