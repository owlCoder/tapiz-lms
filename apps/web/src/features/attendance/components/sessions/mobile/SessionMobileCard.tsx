import { useNamespace } from "../../../../../i18n/useNamespace";
import { SessionType } from "../../../../../constants/SessionTypes";
import { Session } from "../../../../../shared/models/Session";
import { isActive, formatTime, formatDateLong, formatDate } from "../../../../../utils/date";
import { Users, Trash } from "../../../../../shared/components/icons";
import { StatusBadge } from "../../../../../shared/components/ui/feedback/StatusBadge";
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
            <div className="flex gap-2">
              <button onClick={() => onOpen(s)}
                className="flex-1 flex items-center justify-center gap-2 text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 py-2 rounded-xl transition-colors">
                <Users size={15} />
                {t("sessionTable.viewBtn")}
              </button>
              <button onClick={() => onDelete(s.id)} disabled={deletingId === s.id}
                className="flex-1 flex items-center justify-center gap-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 py-2 rounded-xl transition-colors disabled:opacity-40">
                {deletingId === s.id
                  ? <span className="w-3.5 h-3.5 rounded-full border-2 border-red-600 border-t-transparent animate-spin" />
                  : <Trash size={15} />}
                <span>{t("sessionCard.deleting")}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}