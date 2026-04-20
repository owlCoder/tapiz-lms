// Rolling QR card — refreshes the token every 30 seconds while the session is
// active, so students cannot reuse a screenshot from a classmate.
import { memo, useRef, useEffect, useState, useCallback } from "react";
import { sessionService } from "../../services/sessionService";
import type { QRGenerateResponse } from "../../models/qr/QRGenerateResponse";
import type { SessionType } from "../../models/sessions/Session";
import { Refresh } from "../icons";

const ROLL_INTERVAL_MS = 30_000; // rotate every 30 s

interface Props {
  /** The initial QR data returned when the session was first generated. */
  initial: QRGenerateResponse & { expiresAt: string };
  subjectId: number;
  sessionType: SessionType;
  /** Called after every successful rotation so the parent cache stays in sync. */
  onRotated?: (next: QRGenerateResponse) => void;
}

export const RollingQRCard = memo(function RollingQRCard({
  initial,
  subjectId,
  sessionType,
  onRotated,
}: Props) {
  const [current, setCurrent] = useState(initial);
  const [rotating, setRotating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Refs used by the DOM-mutation timer (avoids re-renders on every tick)
  const timerDisplayRef = useRef<HTMLParagraphElement>(null);
  const progressBarRef  = useRef<HTMLDivElement>(null);
  const wrapperRef      = useRef<HTMLDivElement>(null);
  const rollTimerRef    = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const countdownRef    = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const rollCounterRef  = useRef<HTMLSpanElement>(null);
  const rollProgressRef = useRef<HTMLDivElement>(null);

  // ── rotate token ────────────────────────────────────────────────────────────
  const rotate = useCallback(async () => {
    setRotating(true);
    setError(null);
    try {
      const res = await sessionService.generate(
        subjectId,
        current.sessionNumber,
        sessionType,
      );
      setCurrent(res.data);
      onRotated?.(res.data);
    } catch {
      setError("Greška pri rotaciji QR koda – pokušajte ručno.");
    } finally {
      setRotating(false);
    }
  }, [subjectId, current.sessionNumber, sessionType, onRotated]);

  // ── session expiry countdown ─────────────────────────────────────────────────
  useEffect(() => {
    const expiryTime = new Date(current.expiresAt).getTime();

    const tick = () => {
      const remaining = Math.max(0, Math.floor((expiryTime - Date.now()) / 1000));
      if (timerDisplayRef.current) {
        timerDisplayRef.current.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
        timerDisplayRef.current.className = `text-2xl font-bold font-mono ${remaining <= 60 ? "text-amber-600" : "text-emerald-600"}`;
      }
      if (progressBarRef.current) {
        const total = current.expiresInSeconds;
        const pct   = total > 0 ? (remaining / total) * 100 : 0;
        progressBarRef.current.style.width = `${pct}%`;
        progressBarRef.current.style.backgroundColor =
          remaining <= 60 ? "#f59e0b" : "var(--color-primary-700)";
      }
      if (remaining <= 0) {
        clearInterval(countdownRef.current);
        if (wrapperRef.current) wrapperRef.current.style.opacity = "0.4";
      }
    };

    tick();
    countdownRef.current = setInterval(tick, 1_000);
    return () => clearInterval(countdownRef.current);
  }, [current.expiresAt, current.expiresInSeconds]);

  // ── rolling-token countdown (30 s cycle) ─────────────────────────────────────
  useEffect(() => {
    let elapsed = 0;

    const rollTick = () => {
      elapsed += 1_000;
      const remaining = Math.max(0, Math.round((ROLL_INTERVAL_MS - elapsed) / 1_000));
      if (rollCounterRef.current) {
        rollCounterRef.current.textContent = `${remaining}s`;
      }
      if (rollProgressRef.current) {
        const pct = ((ROLL_INTERVAL_MS - elapsed) / ROLL_INTERVAL_MS) * 100;
        rollProgressRef.current.style.width = `${Math.max(0, pct)}%`;
      }
    };

    rollTimerRef.current  = setTimeout(() => rotate(), ROLL_INTERVAL_MS);
    const rollTickInterval = setInterval(rollTick, 1_000);
    rollTick(); // initial paint

    return () => {
      clearTimeout(rollTimerRef.current);
      clearInterval(rollTickInterval);
    };
  // Re-schedule whenever `current` changes (i.e. after each rotation)
  }, [current.qrDataUrl, rotate]);

  return (
    <div className="card text-center space-y-3" style={{ animation: "var(--animate-scale-in)" }}>
      {/* Header row */}
      <div className="flex items-center justify-between mb-1">
        <div className="text-left">
          <p className="text-sm font-semibold text-gray-900">Termin #{current.sessionNumber}</p>
          <p className="text-xs text-gray-400">{current.sessionType ?? "—"}</p>
          <p className="text-xs text-gray-300">ID sesije: {current.sessionId}</p>
        </div>
        <div className="text-right">
          <p ref={timerDisplayRef} className="text-2xl font-bold font-mono text-emerald-600" />
          <p className="text-xs text-gray-400">preostalo</p>
        </div>
      </div>

      {/* QR image */}
      <div ref={wrapperRef} className="relative inline-block rounded-xl overflow-hidden">
        {rotating && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-xl z-10">
            <span className="w-8 h-8 rounded-full border-2 border-primary-600 border-t-transparent animate-spin" />
          </div>
        )}
        <img
          src={current.qrDataUrl}
          alt="QR kod"
          className={`w-64 h-64 mx-auto transition-opacity duration-300 ${rotating ? "opacity-30" : "opacity-100"}`}
        />
        <div
          className="absolute inset-0 rounded-xl pointer-events-none"
          style={{ boxShadow: "0 0 0 3px var(--color-primary-200)", animation: "var(--animate-pulse-soft)" }}
        />
      </div>

      {/* Session expiry bar */}
      <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
        <div
          ref={progressBarRef}
          className="h-1.5 rounded-full transition-all duration-1000"
          style={{ width: "100%", backgroundColor: "var(--color-primary-700)" }}
        />
      </div>

      {/* Rolling-token strip */}
      <div className="flex items-center gap-2 px-3 py-2 bg-primary-50 border border-primary-100 rounded-xl">
        <Refresh size={12} className="text-primary-600 shrink-0" />
        <span className="text-xs text-primary-700 font-medium flex-1 text-left">
          QR rotacija za{" "}
          <span ref={rollCounterRef} className="font-mono font-bold">30s</span>
        </span>
        {/* Rolling progress bar */}
        <div className="flex-1 h-1 bg-primary-200 rounded-full overflow-hidden">
          <div
            ref={rollProgressRef}
            className="h-1 rounded-full bg-primary-600 transition-all duration-1000"
            style={{ width: "100%" }}
          />
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg text-left">
          {error}
        </p>
      )}
    </div>
  );
});
