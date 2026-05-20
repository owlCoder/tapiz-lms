// Desktop table for the sessions page.
import { useTranslation } from "react-i18next";
import { Session } from "../../../../../shared/models/Session";
import { SessionType } from "../../../../../constants/SessionTypes";
import { StatusBadge } from "../../../../../shared/components/ui/feedback/StatusBadge";
import { TypeBadge } from "../TypeBadge";
import { Users } from "../../../../../shared/components/icons";
import { Trash } from "../../../../../shared/components/icons/ActionIcons";
import { isActive, formatTime, formatDateLong, formatDate } from "../../../../../utils/date";
import { Spinner } from "../../../../../shared/components/ui/feedback/Spinner";

interface TableProps {
  sessions: Session[];
  deletingId: number | null;
  onOpen: (s: Session) => void;
  onDelete: (id: number) => void;
}

const TH_STYLE: React.CSSProperties = {
  textAlign: "left",
  padding: "10px 16px",
  fontFamily: "var(--font-mono)",
  fontSize: 9,
  fontWeight: 600,
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: "var(--color-txt-4)",
  background: "var(--color-ink-300)",
  borderBottom: "1px solid var(--color-border)",
};

const TD_STYLE: React.CSSProperties = {
  padding: "10px 16px",
  borderBottom: "1px solid var(--color-border)",
};

export function SessionsDesktopTable({ sessions, deletingId, onOpen, onDelete }: TableProps) {
  const { t } = useTranslation("attendance");
  return (
    <div className="hidden md:block" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th style={TH_STYLE}>Termin</th>
            <th style={TH_STYLE}>Tip</th>
            <th style={TH_STYLE}>Status</th>
            <th style={TH_STYLE}>Istice</th>
            <th style={TH_STYLE}>Kreiran</th>
            <th style={{ ...TH_STYLE, textAlign: "right" }}>Prisustvo</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((s, idx) => {
            const active = isActive(s);
            return (
              <tr
                key={s.id}
                style={{ background: idx % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "var(--color-ink-300)"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = idx % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)"}
              >
                <td style={TD_STYLE}>
                  <div style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "2px 10px",
                    background: "rgba(94,231,255,0.08)",
                    border: "1px solid rgba(94,231,255,0.2)",
                  }}>
                    <span style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "var(--color-primary-300)",
                    }}>
                      Termin&nbsp;{s.sessionNumber}
                    </span>
                  </div>
                </td>
                <td style={TD_STYLE}><TypeBadge type={s.sessionType as SessionType} /></td>
                <td style={TD_STYLE}>
                  <StatusBadge variant={active ? "active" : "inactive"} label={active ? t("sessionCard.active") : t("sessionCard.inactive")} />
                </td>
                <td style={{ ...TD_STYLE, fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--color-txt-2)" }}>
                  {formatDate(s.qrExpiresAt)}&nbsp;{formatTime(s.qrExpiresAt)}
                </td>
                <td style={{ ...TD_STYLE, fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--color-txt-3)" }}>
                  {formatDateLong(s.createdAt)}
                </td>
                <td style={{ ...TD_STYLE, textAlign: "right" }}>
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "nowrap" }}>
                    <button
                      onClick={() => onOpen(s)}
                      title="Prikaži listu studenata i njihovo prisustvo na ovom terminu"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "5px 10px",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "var(--color-primary-300)",
                        background: "transparent",
                        border: "1px solid rgba(94,231,255,0.2)",
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                        transition: "background 0.12s ease",
                      }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(94,231,255,0.08)"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                    >
                      <Users size={13} />
                      <span className="hidden sm:inline">Pregled prisustva</span>
                      <span className="sm:hidden">Pregled</span>
                    </button>
                    <button
                      onClick={() => onDelete(s.id)}
                      disabled={deletingId === s.id}
                      title="Obriši termin i sva prisustva vezana za njega — akcija je nepovratna"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "5px 10px",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "var(--color-warn)",
                        background: "transparent",
                        border: "1px solid rgba(255,122,77,0.2)",
                        cursor: deletingId === s.id ? "not-allowed" : "pointer",
                        opacity: deletingId === s.id ? 0.5 : 1,
                        whiteSpace: "nowrap",
                        transition: "background 0.12s ease",
                      }}
                      onMouseEnter={e => { if (deletingId !== s.id) (e.currentTarget as HTMLElement).style.background = "rgba(255,122,77,0.08)"; }}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                    >
                      {deletingId === s.id
                        ? <Spinner color="border-red-700" />
                        : <Trash size={13} />}
                      <span>{t("sessionCard.deleting")}</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
