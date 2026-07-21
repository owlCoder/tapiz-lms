// Desktop table for the sessions page. Sessions sharing the same number+type (run by
// different assistants) are grouped into a single row; actions become per-assistant menu items.
import { useNamespace } from "../../../../../i18n/useNamespace";
import { DataTable, type Column } from "@tapizlabs/ui";
import type { Session } from "../../../../../shared/models/Session";
import { SessionType } from "../../../../../constants/SessionTypes";
import { TypeBadge } from "../TypeBadge";
import { Users, Trash, ActionMenu, Gear } from "@tapizlabs/ui";
import { formatTime, formatDateLong, formatDate } from "../../../../../utils/date";
import { groupSessionsByNumberAndType, type SessionGroup } from "../types";

interface TableProps {
  sessions: Session[];
  deletingId: number | null;
  onOpen: (s: Session) => void;
  onDelete: (id: number) => void;
}

export function SessionsDesktopTable({ sessions, deletingId, onOpen, onDelete }: TableProps) {
  const { t } = useNamespace("attendance");
  const groups = groupSessionsByNumberAndType(sessions);

  const columns: Column<SessionGroup<Session>>[] = [
    {
      id: "session",
      header: t("sessionTable.colSession"),
      cell: (g) => <TypeBadge type={g.sessionType as SessionType} number={g.sessionNumber} />,
    },
    {
      id: "expires",
      header: t("sessionTable.colExpires"),
      cell: (g) => (
        <div className="flex flex-col gap-0.5">
          {g.sessions.map((s) => (
            <span key={s.id} className="text-xs text-txt-2">
              {formatDate(s.qrExpiresAt)}&nbsp;{formatTime(s.qrExpiresAt)}
            </span>
          ))}
        </div>
      ),
    },
    {
      id: "created",
      header: t("sessionTable.colCreated"),
      cell: (g) => (
        <div className="flex flex-col gap-0.5">
          {g.sessions.map((s) => (
            <span key={s.id} className="text-xs text-txt-3">{formatDateLong(s.createdAt)}</span>
          ))}
        </div>
      ),
    },
    {
      id: "assistant",
      header: t("sessionTable.colAssistant"),
      cell: (g) => (
        <div className="flex flex-col gap-0.5">
          {g.sessions.map((s) => (
            <span key={s.id} className="text-xs text-txt-2">{s.assistant.firstName} {s.assistant.lastName}</span>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="hidden md:block">
      <DataTable<SessionGroup<Session>>
        data={groups}
        columns={columns}
        rowKey={(g) => g.key}
        rowActions={(g) =>
          g.sessions.length === 1 ? (
            <SingleSessionActions session={g.sessions[0]} deletingId={deletingId} onOpen={onOpen} onDelete={onDelete} t={t} />
          ) : (
            <ActionMenu
              label={t("attendanceTable.colActions")}
              icon={<Gear size={13} />}
              buttonVariant="secondary"
              buttonSize="sm"
              items={g.sessions.flatMap((s) => [
                {
                  key: `open-${s.id}`,
                  label: `${t("sessionTable.viewBtn")} - ${s.assistant.firstName} ${s.assistant.lastName}`,
                  icon: <Users size={13} />,
                  onSelect: () => onOpen(s),
                },
                {
                  key: `delete-${s.id}`,
                  label: `${t("sessionCard.deleting")} - ${s.assistant.firstName} ${s.assistant.lastName}`,
                  icon: <Trash size={13} />,
                  danger: true,
                  loading: deletingId === s.id,
                  onSelect: () => onDelete(s.id),
                },
              ])}
            />
          )
        }
      />
    </div>
  );
}

function SingleSessionActions({
  session, deletingId, onOpen, onDelete, t,
}: {
  session: Session;
  deletingId: number | null;
  onOpen: (s: Session) => void;
  onDelete: (id: number) => void;
  t: (key: string) => string;
}) {
  return (
    <ActionMenu
      label={t("attendanceTable.colActions")}
      icon={<Gear size={13} />}
      buttonVariant="secondary"
      buttonSize="sm"
      items={[
        {
          key: "open",
          label: t("sessionTable.viewBtn"),
          icon: <Users size={13} />,
          onSelect: () => onOpen(session),
        },
        {
          key: "delete",
          label: t("sessionCard.deleting"),
          icon: <Trash size={13} />,
          danger: true,
          loading: deletingId === session.id,
          onSelect: () => onDelete(session.id),
        },
      ]}
    />
  );
}

