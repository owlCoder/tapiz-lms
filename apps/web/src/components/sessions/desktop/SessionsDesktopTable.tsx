// Desktop table and mobile card list for the sessions page.
import { Session } from "../../../models/sessions/Session";
import { SessionType } from "../../../constants/SessionTypes";
import { StatusBadge } from "../../ui/feedback/StatusBadge";
import { TypeBadge } from "../TypeBadge";
import { Users } from "../../icons";
import { Trash } from "../../icons/ActionIcons";
import { isActive, formatTime, formatDateLong, formatDate } from "../../../utils/date";
import { Tooltip } from "../../ui/Tooltip";

interface TableProps {
  sessions: Session[];
  deletingId: number | null;
  onOpen: (s: Session) => void;
  onDelete: (id: number) => void;
}

export function SessionsDesktopTable({ sessions, deletingId, onOpen, onDelete }: TableProps) {
  return (
    <div className="card overflow-hidden p-0 hidden md:block">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Termin</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Tip</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Ističe</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Kreiran</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Prisustvo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-50">
            {sessions.map((s) => {
              const active = isActive(s);
              return (
                <tr key={s.id} className="hover:bg-gray-50/70 transition-colors">
                  <td className="px-4 py-3">
                    <div className="w-20 h-6 bg-primary-50 rounded-lg flex items-center justify-center">
                      <span className="text-xs font-bold text-primary-700">Termin&nbsp;{s.sessionNumber}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3"><TypeBadge type={s.sessionType as SessionType} /></td>
                  <td className="px-4 py-3">
                    <StatusBadge variant={active ? "active" : "inactive"} label={active ? "Aktivan" : "Neaktivan"} />
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {formatDate(s.qrExpiresAt)}&nbsp;{formatTime(s.qrExpiresAt)}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-400">{formatDateLong(s.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2 flex-nowrap">
                      <Tooltip text="Prikaži listu studenata i njihovo prisustvo na ovom terminu">
                        <button onClick={() => onOpen(s)}
                          className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-primary-700 hover:bg-primary-50 px-2 py-1.5 rounded-lg transition-colors whitespace-nowrap">
                          <Users size={13} />
                          <span className="hidden sm:inline">Pregled prisustva</span>
                          <span className="sm:hidden">Pregled</span>
                        </button>
                      </Tooltip>
                      <Tooltip text="Obriši termin i sva prisustva vezana za njega — akcija je nepovratna">
                        <button onClick={() => onDelete(s.id)} disabled={deletingId === s.id}
                          className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-red-500 hover:bg-red-50 px-2 py-1.5 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap">
                          {deletingId === s.id
                            ? <span className="w-3 h-3 rounded-full border-2 border-red-500 border-t-transparent animate-spin" />
                            : <Trash size={13} />}
                          <span>Brisanje</span>
                        </button>
                      </Tooltip>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

