import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Shield, Ban, Check, X, Clock, SegmentedTabs } from "@tapizlabs/ui";
import { useMaintenance } from "../../hooks/useMaintenance";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";

function pad(n: number) { return String(n).padStart(2, "0"); }

/** Local datetime-local min value one minute from now, so the picker can't submit a past time. */
function minScheduleValue(): string {
  const d = new Date(Date.now() + 60_000);
  d.setSeconds(0, 0);
  const tzOffsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}

export function MaintenanceCard() {
  const { t } = useTranslation("dashboard");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const {
    isActive, expiresAt, start, stop,
    scheduledStartAt, scheduledDurationMinutes, schedule, cancelSchedule,
  } = useMaintenance();

  const runAction = (action: () => Promise<void>) => {
    void action().catch((error) => showToast(resolveApiError(error, t("maintenance.actionError")), false));
  };
  const [duration, setDuration] = useState(15);
  const [confirm, setConfirm] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [mode, setMode] = useState<"now" | "later">("now");
  const [scheduleAt, setScheduleAt] = useState("");
  const [scheduleDuration, setScheduleDuration] = useState(15);
  const [scheduleMessage, setScheduleMessage] = useState("");
  const [scheduledRemaining, setScheduledRemaining] = useState(0);

  useEffect(() => {
    if (!isActive || !expiresAt) return;
    const tick = () => setRemaining(Math.max(0, expiresAt - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [isActive, expiresAt]);

  useEffect(() => {
    if (!scheduledStartAt) return;
    const tick = () => setScheduledRemaining(Math.max(0, scheduledStartAt - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [scheduledStartAt]);

  const remM = Math.floor(remaining / 60_000);
  const remS = Math.floor((remaining % 60_000) / 1000);

  const scheduledRemM = Math.floor(scheduledRemaining / 60_000);
  const scheduledRemS = Math.floor((scheduledRemaining % 60_000) / 1000);

  return (
    <div className={`mt-2 flex flex-wrap items-center gap-0 overflow-hidden rounded-xl border border-border/70 text-xs shadow-sm ${isActive ? "bg-tint-peach" : "bg-ink-200"}`}>
      {/* Status label */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 border-r border-border shrink-0">
        <div className={`w-7 h-7 shrink-0 flex items-center justify-center rounded-md border relative ${isActive ? "border-warn/40 bg-warn/10 text-warn" : "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"}`}>
          {isActive && <span className="absolute inset-0 rounded-md border border-warn/40 tz-pulse" />}
          <Shield size={13} />
        </div>
        <span className={`font-medium ${isActive ? "text-warn" : "text-txt-3"}`}>
          {isActive ? t("maintenance.active") : t("maintenance.inactive")}
        </span>
      </div>

      {/* Active state - countdown + stop */}
      {isActive && (
        <>
          <div className="flex flex-col px-4 py-2.5 border-r border-border">
            <span className="text-2xs font-semibold text-txt-4 mb-0.5">{t("maintenance.remaining")}</span>
            <span className="font-semibold tracking-[.04em] text-warn">{pad(remM)}:{pad(remS)}</span>
          </div>
          <div className="flex-1" />
          <button
            onClick={() => runAction(stop)}
            className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-warn hover:bg-warn/10 transition-colors text-2xs font-medium shrink-0"
          >
            <Ban size={12} />
            <span>{t("maintenance.stop")}</span>
          </button>
        </>
      )}

      {/* Inactive + already scheduled — countdown to the announced window + cancel */}
      {!isActive && scheduledStartAt && (
        <>
          <div className="flex flex-col px-4 py-2.5 border-r border-border">
            <span className="text-2xs font-semibold text-txt-4 mb-0.5">{t("maintenance.scheduledCountdown")}</span>
            <span className="font-semibold tracking-[.04em] text-primary-300">{pad(scheduledRemM)}:{pad(scheduledRemS)}</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2.5 border-r border-border text-txt-3">
            <Clock size={12} />
            <span>{new Date(scheduledStartAt).toLocaleString()} · {scheduledDurationMinutes} min</span>
          </div>
          <div className="flex-1" />
          <button
            onClick={() => runAction(cancelSchedule)}
            className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-warn hover:bg-warn/10 transition-colors text-2xs font-medium shrink-0"
          >
            <Ban size={12} />
            <span>{t("maintenance.cancelScheduleBtn")}</span>
          </button>
        </>
      )}

      {/* Inactive + not scheduled - mode tabs, confirm flow, or schedule form */}
      {!isActive && !scheduledStartAt && !confirm && (
        <>
          <div className="flex items-center px-3 py-2 border-r border-border shrink-0">
            <SegmentedTabs
              size="sm"
              activeId={mode}
              onChange={(id) => setMode(id as "now" | "later")}
              items={[
                { id: "now", label: t("maintenance.scheduleTab") },
                { id: "later", label: t("maintenance.scheduleForLaterTab") },
              ]}
            />
          </div>

          {mode === "now" && (
            <>
              <div className="flex items-center gap-3 px-4 py-2.5 border-r border-border flex-1 min-w-50">
                <span className="text-2xs font-semibold text-txt-4 shrink-0">{t("maintenance.duration")}</span>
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
                className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-txt-3 hover:text-txt-1 hover:bg-ink-200 transition-colors text-2xs font-medium shrink-0"
              >
                <Shield size={12} />
                <span>{t("maintenance.start")}</span>
              </button>
            </>
          )}

          {mode === "later" && (
            <>
              <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 border-r border-border flex-1 min-w-70">
                <input
                  type="datetime-local"
                  min={minScheduleValue()}
                  value={scheduleAt}
                  onChange={e => setScheduleAt(e.target.value)}
                  className="rounded-md border border-border bg-ink-100 px-2 py-1 text-2xs"
                />
                <input
                  type="range" min={1} max={60} value={scheduleDuration}
                  onChange={e => setScheduleDuration(Number(e.target.value))}
                  className="w-24 h-0.5 cursor-pointer accent-primary-300"
                />
                <span className="font-semibold tracking-[.04em] text-primary-300 w-12 text-right">{scheduleDuration} min</span>
                <input
                  type="text"
                  maxLength={280}
                  value={scheduleMessage}
                  onChange={e => setScheduleMessage(e.target.value)}
                  placeholder={t("maintenance.scheduledMessagePlaceholder")}
                  className="flex-1 min-w-40 rounded-md border border-border bg-ink-100 px-2 py-1 text-2xs"
                />
              </div>
              <div className="flex-1 hidden sm:block" />
              <button
                disabled={!scheduleAt}
                onClick={() => {
                  const startAt = new Date(scheduleAt).getTime();
                  runAction(() => schedule(startAt, scheduleDuration, scheduleMessage.trim() || null));
                }}
                className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-txt-3 hover:text-txt-1 hover:bg-ink-200 transition-colors text-2xs font-medium shrink-0 disabled:opacity-40 disabled:pointer-events-none"
              >
                <Clock size={12} />
                <span>{t("maintenance.scheduleBtn")}</span>
              </button>
            </>
          )}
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
              onClick={() => { runAction(() => start(duration)); setConfirm(false); }}
              className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-good hover:bg-good/10 transition-colors text-2xs font-medium"
            >
              <Check size={12} /> {t("maintenance.confirmBtn")}
            </button>
            <button
              onClick={() => setConfirm(false)}
              className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-txt-3 hover:text-txt-1 hover:bg-ink-200 transition-colors text-2xs font-medium"
            >
              <X size={12} /> {t("maintenance.cancelBtn")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
