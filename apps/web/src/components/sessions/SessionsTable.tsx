// Desktop table and mobile card list for the sessions page.
import { Session } from "../../models/sessions/Session";
import { SessionType } from "../../constants/SessionTypes";
import { StatusBadge } from "../ui/feedback/StatusBadge";
import { TypeBadge } from "./TypeBadge";
import { Users } from "../icons";
import { Trash } from "../icons/ActionIcons";

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "2-digit" });
}
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" });
}
function formatDateLong(iso: string) {
  return new Date(iso).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function isActive(s: Session) {
  return s.isActive && new Date() < new Date(s.qrExpiresAt);
}

// ── Desktop table ──────────────────────────────────────────────────────────────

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
                      <button onClick={() => onOpen(s)}
                        className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-primary-700 hover:bg-primary-50 px-2 py-1.5 rounded-lg transition-colors whitespace-nowrap">
                        <Users size={13} />
                        <span className="hidden sm:inline">Pregled prisustva</span>
                        <span className="sm:hidden">Pregled</span>
                      </button>
                      <button onClick={() => onDelete(s.id)} disabled={deletingId === s.id}
                        className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-red-500 hover:bg-red-50 px-2 py-1.5 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap">
                        <Trash size={13} /><span>Brisanje</span>
                      </button>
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

// ── Mobile cards ───────────────────────────────────────────────────────────────

export function SessionsMobileCards({ sessions, deletingId, onOpen, onDelete }: TableProps) {
  return (
    <div className="space-y-3 md:hidden">
      {sessions.map((s) => {
        const active = isActive(s);
        return (
          <div key={s.id} className="card p-4 space-y-3" style={{ animation: "var(--animate-fade-in-up)" }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-20 h-6 bg-primary-50 rounded-lg flex items-center justify-center">
                  <span className="text-xs font-bold text-primary-700">Termin&nbsp;{s.sessionNumber}</span>
                </div>
                <StatusBadge variant={active ? "active" : "inactive"} label={active ? "Aktivan" : "Neaktivan"} />
              </div>
              <TypeBadge type={s.sessionType as SessionType} />
            </div>
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>
                Ističe:{" "}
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
                Pregled prisustva
              </button>
              <button onClick={() => onDelete(s.id)} disabled={deletingId === s.id}
                className="flex-1 flex items-center justify-center gap-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 py-2 rounded-xl transition-colors disabled:opacity-40">
                <Trash size={15} /><span>Brisanje</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
