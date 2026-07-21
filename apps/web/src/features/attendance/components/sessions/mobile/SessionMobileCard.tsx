// Mobile cards for the sessions page. Sessions sharing the same number+type (run by
// different assistants) are grouped into a single card, one sub-row per assistant.
import { useNamespace } from "../../../../../i18n/useNamespace";
import { SessionType } from "../../../../../constants/SessionTypes";
import { Session } from "../../../../../shared/models/Session";
import { formatTime, formatDateLong, formatDate } from "../../../../../utils/date";
import { Users, Trash } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { TypeBadge } from "../TypeBadge";
import { groupSessionsByNumberAndType } from "../types";

interface TableProps {
  sessions: Session[];
  deletingId: number | null;
  onOpen: (s: Session) => void;
  onDelete: (id: number) => void;
}

export function SessionsMobileCards({ sessions, deletingId, onOpen, onDelete }: TableProps) {
  const { t } = useNamespace("attendance");
  const groups = groupSessionsByNumberAndType(sessions);

  return (
    <div className="space-y-3 md:hidden">
      {groups.map((g) => (
        <div key={g.key} className="card p-4 space-y-3" style={{ animation: "var(--animate-fade-in-up)" }}>
          <TypeBadge type={g.sessionType as SessionType} number={g.sessionNumber} />

          <div className="space-y-3 divide-y divide-border">
            {g.sessions.map((s) => {
              return (
                <div key={s.id} className="pt-3 first:pt-0 space-y-2">
                  <div className="text-xs text-txt-2 font-medium">{s.assistant.firstName} {s.assistant.lastName}</div>
                  <div className="flex items-center justify-between text-xs text-txt-3">
                    <span>
                      {t("sessionTable.colExpires")}:{" "}
                      <span className="text-txt-2 font-medium">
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
        </div>
      ))}
    </div>
  );
}
