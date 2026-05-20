import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Shield, Ban, Check, X } from "../../../../shared/components/icons";
import { useMaintenance } from "../../hooks/useMaintenance";

function pad(n: number) { return String(n).padStart(2, "0"); }

export function MaintenanceCard({ userId }: { userId: number }) {
  const { t } = useTranslation("dashboard");
  const { isActive, expiresAt, start, stop } = useMaintenance();
  const [duration, setDuration] = useState(15);
  const [confirm, setConfirm] = useState(false);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!isActive || !expiresAt) return;
    const tick = () => setRemaining(Math.max(0, expiresAt - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [isActive, expiresAt]);

  const remM = Math.floor(remaining / 60_000);
  const remS = Math.floor((remaining % 60_000) / 1000);

  return (
    <div className={`flex flex-wrap items-center gap-0 border-b border-t border-border bg-ink-100 text-[11px] font-mono mt-2 ${isActive ? "border-l-[3px] border-l-warn" : ""}`}>
      {/* Status label */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 border-r border-border shrink-0">
        <div className={`w-7 h-7 shrink-0 flex items-center justify-center border relative ${isActive ? "border-warn/40 bg-warn/10 text-warn" : "border-border-hi bg-ink-300 text-primary-300"}`}>
          {isActive && <span className="absolute inset-0 border border-warn/40 tz-pulse" />}
          <Shield size={13} />
        </div>
        <span className={`tracking-[.06em] font-medium ${isActive ? "text-warn" : "text-txt-3"}`}>
          {isActive ? t("maintenance.active") : t("maintenance.inactive")}
        </span>
      </div>

      {/* Active state — countdown + stop */}
      {isActive && (
        <>
          <div className="flex flex-col px-4 py-2.5 border-r border-border">
            <span className="text-[9px] tracking-[.2em] text-txt-4 uppercase mb-0.5">{t("maintenance.remaining")}</span>
            <span className="font-semibold tracking-[.04em] text-warn">{pad(remM)}:{pad(remS)}</span>
          </div>
          <div className="flex-1" />
          <button
            onClick={stop}
            className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-warn hover:bg-warn/10 transition-colors tracking-[.08em] uppercase text-[10px] font-medium shrink-0"
          >
            <Ban size={12} />
            <span>{t("maintenance.stop")}</span>
          </button>
        </>
      )}

      {/* Inactive state — confirm flow or duration picker */}
      {!isActive && !confirm && (
        <>
          <div className="flex items-center gap-3 px-4 py-2.5 border-r border-border flex-1 min-w-50">
            <span className="text-[9px] tracking-[.2em] text-txt-4 uppercase shrink-0">{t("maintenance.duration")}</span>
            <input
              type="range" min={1} max={60} value={duration}
              onChange={e => setDuration(Number(e.target.value))}
              className="flex-1 h-0.5 cursor-pointer accent-primary-300"
            />
            <span className="font-semibold tracking-[.04em] text-primary-300 shrink-0 w-12 text-right">{duration} min</span>
          </div>
          <div className="flex-1 hidden sm:block" />
          <button
            onClick={() => setConfirm(true)}
            className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-txt-3 hover:text-txt-1 hover:bg-ink-200 transition-colors tracking-[.08em] uppercase text-[10px] font-medium shrink-0"
          >
            <Shield size={12} />
            <span>{t("maintenance.start")}</span>
          </button>
        </>
      )}

      {/* Confirm step */}
      {!isActive && confirm && (
        <>
          <div className="flex items-center gap-2.5 px-4 py-2.5 border-r border-border flex-1">
            <div className="w-0.5 self-stretch bg-warn shrink-0" />
            <span className="text-txt-2 tracking-[.03em]">
              {t("maintenance.confirmQuestion", { duration })}
            </span>
          </div>
          <div className="flex-1 hidden sm:block" />
          <div className="flex shrink-0">
            <button
              onClick={() => { start(duration, userId); setConfirm(false); }}
              className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-good hover:bg-good/10 transition-colors tracking-[.08em] uppercase text-[10px] font-medium"
            >
              <Check size={12} /> {t("maintenance.confirmBtn")}
            </button>
            <button
              onClick={() => setConfirm(false)}
              className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-txt-3 hover:text-txt-1 hover:bg-ink-200 transition-colors tracking-[.08em] uppercase text-[10px] font-medium"
            >
              <X size={12} /> {t("maintenance.cancelBtn")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
