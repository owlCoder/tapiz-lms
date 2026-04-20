// Rolling QR card — refreshes the token every 15 seconds while the session is
// active, so students cannot reuse a screenshot from a classmate.
import { memo, useRef, useEffect, useState, useCallback } from "react";
import { sessionService } from "../../services/sessionService";
import type { QRGenerateResponse } from "../../models/qr/QRGenerateResponse";
import type { SessionType } from "../../models/sessions/Session";
import { Refresh, Ban } from "../icons";

const ROLL_INTERVAL_MS = 15_000;

interface Props {
  initial: QRGenerateResponse & { expiresAt: string };
  subjectId: number;
  sessionType: SessionType;
  onRotated?: (next: QRGenerateResponse) => void;
  onInvalidated?: (sessionId: number) => void;
}

export const RollingQRCard = memo(function RollingQRCard({
  initial,
  subjectId,
  sessionType,
  onRotated,
  onInvalidated,
}: Props) {
  const [current, setCurrent] = useState(initial);
  const [rotating, setRotating] = useState(false);
  const [invalidating, setInvalidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpired, setIsExpired] = useState(false);

  // DOM refs for countdown displays
  const timerDisplayRef = useRef<HTMLParagraphElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const rollCounterRef = useRef<HTMLSpanElement>(null);
  const rollProgressRef = useRef<HTMLDivElement>(null);

  // Persistent rolling timer – initialized ONCE per card mount, never resets on QR update
  const rollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextRotationTimeRef = useRef<number>(Date.now() + ROLL_INTERVAL_MS);
  const rotatingRef = useRef(false);
  rotatingRef.current = rotating;

  // ── rotate token ────────────────────────────────────────────────────────────
  const rotate = useCallback(async () => {
    if (isExpired || rotatingRef.current) return;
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
      // Advance deadline by one full interval — countdown continues from where it left off
      nextRotationTimeRef.current = Date.now() + ROLL_INTERVAL_MS;
    } catch {
      setError("Greška pri rotaciji QR koda – pokušajte ručno.");
      nextRotationTimeRef.current = Date.now() + ROLL_INTERVAL_MS;
    } finally {
      setRotating(false);
    }
  }, [subjectId, current.sessionNumber, sessionType, onRotated, isExpired]);

  // ── invalidate (poništi) session ─────────────────────────────────────────────
  const handleInvalidate = useCallback(async () => {
    if (invalidating) return;
    setInvalidating(true);
    setError(null);
    try {
      await sessionService.delete(current.sessionId);
      onInvalidated?.(current.sessionId);
    } catch {
      setError("Greška pri poništavanju QR koda.");
      setInvalidating(false);
    }
  }, [current.sessionId, invalidating, onInvalidated]);

  // ── session expiry countdown (main timer) ───────────────────────────────────
  // Captured ONCE at mount from initial prop. QR token rotation does NOT extend
  // the session expiry, so we must never reset this timer on QR refresh.
  const expiryTimeRef = useRef<number>(new Date(initial.expiresAt).getTime());
  const totalSecondsRef = useRef<number>(initial.expiresInSeconds);

  useEffect(() => {
    const tick = () => {
      const remaining = Math.max(0, Math.floor((expiryTimeRef.current - Date.now()) / 1000));
      const expired = remaining <= 0;
      setIsExpired(expired);

      if (timerDisplayRef.current) {
        timerDisplayRef.current.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
        timerDisplayRef.current.className = `text-2xl font-bold font-mono ${remaining <= 60 ? "text-amber-600" : "text-emerald-600"}`;
      }
      if (progressBarRef.current) {
        const total = totalSecondsRef.current;
        const percent = total > 0 ? (remaining / total) * 100 : 0;
        progressBarRef.current.style.width = `${percent}%`;
        progressBarRef.current.style.backgroundColor = remaining <= 60 ? "#f59e0b" : "var(--color-primary-700)";
      }
      if (expired) {
        if (wrapperRef.current) wrapperRef.current.style.opacity = "0.4";
        // Synchronously mark as expired so the rolling interval sees it immediately
        // without waiting for a React re-render to update isExpiredRef.current.
        isExpiredRef.current = true;
        if (rollingIntervalRef.current) {
          clearInterval(rollingIntervalRef.current);
          rollingIntervalRef.current = null;
        }
        // Zero out the rolling UI instantly
        if (rollCounterRef.current) rollCounterRef.current.textContent = "0s";
        if (rollProgressRef.current) rollProgressRef.current.style.width = "0%";
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // ← runs once at mount; expiryTime never changes during a session's lifetime

  // ── persistent rolling countdown – starts ONCE per card mount ───────────────
  // Reads isExpired and rotate through refs so the interval is NEVER restarted
  // on state changes, meaning the countdown always continues from where it stopped.
  const isExpiredRef = useRef(false);
  isExpiredRef.current = isExpired;
  const rotateRef = useRef(rotate);
  rotateRef.current = rotate;

  useEffect(() => {
    const updateRollingUI = () => {
      if (isExpiredRef.current) {
        if (rollingIntervalRef.current) clearInterval(rollingIntervalRef.current);
        return;
      }

      const now = Date.now();
      const remainingMs = Math.max(0, nextRotationTimeRef.current - now);
      const remainingSec = Math.ceil(remainingMs / 1000);

      if (rollCounterRef.current) {
        rollCounterRef.current.textContent = `${remainingSec}s`;
      }
      if (rollProgressRef.current) {
        const percent = (remainingMs / ROLL_INTERVAL_MS) * 100;
        rollProgressRef.current.style.width = `${Math.max(0, percent)}%`;
      }

      // Trigger rotation when deadline passes and not already rotating
      if (remainingMs <= 0 && !rotatingRef.current) {
        rotateRef.current();
      }
    };

    updateRollingUI();
    rollingIntervalRef.current = setInterval(updateRollingUI, 1000);

    return () => {
      if (rollingIntervalRef.current) clearInterval(rollingIntervalRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // ← empty: starts once per mount, everything read via refs

  // Reset nextRotationTime when the component mounts (or if initial QR changes externally)
  useEffect(() => {
    nextRotationTimeRef.current = Date.now() + ROLL_INTERVAL_MS;
  }, [initial.qrDataUrl]);

  return (
    <div className="card text-center space-y-3" style={{ animation: "var(--animate-scale-in)" }}>
      {/* Header row */}
      <div className="flex items-center justify-between mb-1">
        <div className="text-left">
          <p className="text-sm font-semibold text-gray-900">Termin #{current.sessionNumber}</p>
          <p className="text-xs text-gray-400">{current.sessionType ?? "—"}</p>
          <p className="text-xs text-gray-300">ID sesije: {current.sessionId}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <p ref={timerDisplayRef} className="text-2xl font-bold font-mono text-emerald-600" />
            <p className="text-xs text-gray-400">preostalo</p>
          </div>
          {/* Invalidate / poništi button */}
          <button
            onClick={handleInvalidate}
            disabled={invalidating || isExpired}
            title="Poništi QR kod"
            className={[
              "ml-1 w-8 h-8 rounded-lg flex items-center justify-center transition-all shrink-0",
              "border border-red-200 text-red-400 hover:bg-red-50 hover:text-red-600 hover:border-red-300",
              "disabled:opacity-40 disabled:cursor-not-allowed",
            ].join(" ")}
          >
            {invalidating
              ? <span className="w-3.5 h-3.5 rounded-full border-2 border-red-400 border-t-transparent animate-spin" />
              : <Ban size={14} />
            }
          </button>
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

      {/* Rolling-token strip – continuous countdown */}
      <div className="flex items-center gap-2 px-3 py-2 bg-primary-50 border border-primary-100 rounded-xl">
        <Refresh size={12} className="text-primary-600 shrink-0" />
        <span className="text-xs text-primary-700 font-medium flex-1 text-left">
          QR rotacija za{" "}
          <span ref={rollCounterRef} className="font-mono font-bold">15s</span>
        </span>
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