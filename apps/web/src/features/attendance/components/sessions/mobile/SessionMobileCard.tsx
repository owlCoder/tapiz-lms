import { useNamespace } from "../../../../../i18n/useNamespace";
import { SessionType } from "../../../../../constants/SessionTypes";
import { Session } from "../../../../../shared/models/Session";
import { isActive, formatTime, formatDateLong, formatDate } from "../../../../../utils/date";
import { Users, Trash } from "../../../../../shared/components/icons";
import { StatusBadge } from "../../../../../shared/components/ui/feedback/StatusBadge";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { TypeBadge } from "../TypeBadge";

interface TableProps {
  sessions: Session[];
  deletingId: number | null;
  onOpen: (s: Session) => void;
  onDelete: (id: number) => void;
}

export function SessionsMobileCards({ sessions, deletingId, onOpen, onDelete }: TableProps) {
  const { t } = useNamespace("attendance");
  return (
    <div className="space-y-3 md:hidden">
      {sessions.map((s) => {
        const active = isActive(s);
        return (
          <div key={s.id} className="card p-4 space-y-3" style={{ animation: "var(--animate-fade-in-up)" }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-20 h-6 bg-primary-50 rounded-lg flex items-center justify-center">
                  <span className="text-xs font-bold text-primary-700">{t("sessionTable.colSession")}&nbsp;{s.sessionNumber}</span>
                </div>
                <StatusBadge variant={active ? "active" : "inactive"} label={active ? t("sessionCard.active") : t("sessionCard.inactive")} />
              </div>
              <TypeBadge type={s.sessionType as SessionType} />
            </div>
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>
                {t("sessionTable.colExpires")}:{" "}
                <span className="text-gray-600 font-medium">
                  {formatDate(s.qrExpiresAt)}&nbsp;{formatTime(s.qrExpiresAt)}
                </span>
              </span>
              <span>{formatDateLong(s.createdAt)}</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                variant="muted-primary"
                size="md"
                fullWidth
                icon={<Users size={15} />}
                onClick={() => onOpen(s)}
              >
                {t("sessionTable.viewBtn")}
              </Button>
              <Button
                variant="outline-danger"
                size="md"
                fullWidth
                icon={deletingId === s.id ? undefined : <Trash size={15} />}
                loading={deletingId === s.id}
                onClick={() => onDelete(s.id)}
              >
                {t("sessionCard.deleting")}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
