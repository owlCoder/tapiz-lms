// Desktop table for the sessions page.
import { useNamespace } from "../../../../../i18n/useNamespace";
import { DataTable, type Column } from "../../../../../shared/components/ui/table";
import type { Session } from "../../../../../shared/models/Session";
import { SessionType } from "../../../../../constants/SessionTypes";
import { StatusBadge } from "../../../../../shared/components/ui/feedback/StatusBadge";
import { TypeBadge } from "../TypeBadge";
import { Users, Trash } from "../../../../../shared/components/icons";
import { isActive, formatTime, formatDateLong, formatDate } from "../../../../../utils/date";
import { Spinner } from "../../../../../shared/components/ui/feedback/Spinner";

interface TableProps {
  sessions: Session[];
  deletingId: number | null;
  onOpen: (s: Session) => void;
  onDelete: (id: number) => void;
}

export function SessionsDesktopTable({ sessions, deletingId, onOpen, onDelete }: TableProps) {
  const { t } = useNamespace("attendance");

  const columns: Column<Session>[] = [
    {
      id: "session",
      header: t("sessionTable.colSession"),
      cell: (s) => (
        <div className="inline-flex items-center justify-center px-2.5 py-0.5 bg-primary-300/8 border border-primary-300/20">
          <span className="font-mono text-[11px] font-bold text-primary-300">
            {t("sessionTable.colSession")}&nbsp;{s.sessionNumber}
          </span>
        </div>
      ),
    },
    {
      id: "type",
      header: t("sessionTable.colType"),
      cell: (s) => <TypeBadge type={s.sessionType as SessionType} />,
    },
    {
      id: "status",
      header: t("sessionTable.colStatus"),
      cell: (s) => {
        const active = isActive(s);
        return <StatusBadge variant={active ? "active" : "inactive"} label={active ? t("sessionCard.active") : t("sessionCard.inactive")} />;
      },
    },
    {
      id: "expires",
      header: t("sessionTable.colExpires"),
      cell: (s) => (
        <span className="font-mono text-xs text-txt-2">
          {formatDate(s.qrExpiresAt)}&nbsp;{formatTime(s.qrExpiresAt)}
        </span>
      ),
    },
    {
      id: "created",
      header: t("sessionTable.colCreated"),
      cell: (s) => (
        <span className="font-mono text-xs text-txt-3">{formatDateLong(s.createdAt)}</span>
      ),
    },
  ];

  return (
    <div className="hidden md:block">
      <DataTable<Session>
        data={sessions}
        columns={columns}
        rowKey={(s) => String(s.id)}
        rowActions={(s) => (
          <div className="flex justify-end gap-2 flex-nowrap">
            <button
              onClick={() => onOpen(s)}
              title={t("sessionTable.viewBtnTitle")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-primary-300 border border-primary-300/20 bg-transparent hover:bg-primary-300/8 transition-colors whitespace-nowrap"
            >
              <Users size={13} />
              <span className="hidden sm:inline">{t("sessionTable.viewBtn")}</span>
              <span className="sm:hidden">{t("sessionTable.viewBtnShort")}</span>
            </button>
            <button
              onClick={() => onDelete(s.id)}
              disabled={deletingId === s.id}
              title={t("sessionTable.deleteTitle")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-warn border border-warn/20 bg-transparent hover:bg-warn/8 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {deletingId === s.id ? <Spinner color="border-red-700" /> : <Trash size={13} />}
              <span>{t("sessionCard.deleting")}</span>
            </button>
          </div>
        )}
      />
    </div>
  );
}
