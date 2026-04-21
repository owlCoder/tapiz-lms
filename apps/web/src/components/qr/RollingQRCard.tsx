import { memo, useRef, useEffect, useState, useCallback } from "react";
import { sessionService } from "../../services/sessionService";
import type { QRGenerateResponse } from "../../models/qr/QRGenerateResponse";
import type { SessionType } from "../../models/sessions/Session";
import { Ban, Clock, Shield, Info, ArrowRight } from "../icons";

const ROLL_INTERVAL_MS = 30_000;  // rotate token every 30 s
const PREFETCH_MS      =  5_000;  // start preparing new token 5 s before rotation

interface Props {
  initial: QRGenerateResponse & { expiresAt: string };
  subjectId: number;
  sessionType: SessionType;
  onRotated?: (next: QRGenerateResponse) => void;
  onInvalidated?: (sessionId: number) => void;
}

export const RollingQRCard = memo(function RollingQRCard({
  initial,
  onRotated,
  onInvalidated,
}: Props) {
  // Freeze the initial value — we never want prop changes (e.g. from React Query
  // refetch) to reset the countdown. All updates flow through `rotate()` instead.
  const initialRef = useRef(initial);
  // subjectId and sessionType kept in Props for callers — rotation now uses sessionId directly
  const [current, setCurrent] = useState(initialRef.current);
  const [rotating, setRotating] = useState(false);
  const [invalidating, setInvalidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Compute initial expired state synchronously so first render is correct
  const initialExpired = Date.now() >= new Date(initialRef.current.expiresAt).getTime();
  const [isExpired, setIsExpired] = useState(initialExpired);

  // DOM refs
  const timerDisplayRef  = useRef<HTMLParagraphElement>(null);
  const headerTimerRef   = useRef<HTMLParagraphElement>(null);
  const progressBarRef   = useRef<HTMLDivElement>(null);
  const wrapperRef      = useRef<HTMLDivElement>(null);
  const rollCounterRef  = useRef<HTMLSpanElement>(null);
  const rollProgressRef = useRef<HTMLDivElement>(null);

  // Rolling timer refs
  const rollingIntervalRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextRotationTimeRef = useRef<number>(Date.now() + ROLL_INTERVAL_MS);
  const rotatingRef         = useRef(false);
  rotatingRef.current = rotating;

  // isExpired as a ref so interval callbacks always see the latest value
  const isExpiredRef = useRef(initialExpired);
  isExpiredRef.current = isExpired;

  // Session expiry is fixed at creation time — frozen in refs, never updated.
  // Neither token rotation nor React Query refetch may change these values.
  const expiryTimeRef   = useRef<number>(new Date(initialRef.current.expiresAt).getTime());
  const totalSecondsRef = useRef<number>(initialRef.current.expiresInSeconds);

  // ── rotate token ────────────────────────────────────────────────────────────
  const rotate = useCallback(async () => {
    // Guard: never rotate if session has already expired
    if (isExpiredRef.current || rotatingRef.current) return;
    setRotating(true);
    setError(null);
    try {
      // Use the dedicated rotate endpoint — it changes only the QR token,
      // never the session expiresAt, so the countdown is unaffected.
      const res = await sessionService.rotate(current.sessionId);
      // After the async call, re-check expiry — session may have expired while waiting
      if (isExpiredRef.current) return;
      // Only update the QR image — session expiry stays frozen at creation time
      setCurrent((prev) => ({ ...prev, qrDataUrl: res.data.qrDataUrl }));
      onRotated?.(res.data);
      nextRotationTimeRef.current = Date.now() + ROLL_INTERVAL_MS;
    } catch {
      setError("Greška pri rotaciji QR koda – pokušajte ručno.");
      nextRotationTimeRef.current = Date.now() + ROLL_INTERVAL_MS;
    } finally {
      setRotating(false);
    }
  }, [current.sessionId, onRotated]);

  // ── invalidate session ─────────────────────────────────────────────────────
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

  // ── session expiry countdown ───────────────────────────────────────────────
  useEffect(() => {
    // If already expired on mount, just set visual state and bail
    if (isExpiredRef.current) {
      if (wrapperRef.current) wrapperRef.current.style.opacity = "0.4";
      if (timerDisplayRef.current) timerDisplayRef.current.textContent = "0:00";
      if (progressBarRef.current)  progressBarRef.current.style.width  = "0%";
      return;
    }

    const tick = () => {
      const remaining = Math.max(0, Math.floor((expiryTimeRef.current - Date.now()) / 1000));
      const expired   = remaining <= 0;

      if (timerDisplayRef.current) {
        timerDisplayRef.current.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
        timerDisplayRef.current.className   = `font-mono font-semibold`;
      }
      if (headerTimerRef.current) {
        headerTimerRef.current.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
        headerTimerRef.current.className   = `text-2xl font-bold font-mono ${remaining <= 60 ? "text-amber-500" : "text-emerald-600"}`;
      }
      if (progressBarRef.current) {
        const total   = totalSecondsRef.current;
        const percent = total > 0 ? (remaining / total) * 100 : 0;
        progressBarRef.current.style.width           = `${percent}%`;
        progressBarRef.current.style.backgroundColor = remaining <= 60 ? "#f59e0b" : "var(--color-primary-700)";
      }

      if (expired) {
        // Mark expired first — this stops rotate() from running even if rolling
        // interval fires at the same tick
        isExpiredRef.current = true;
        setIsExpired(true);

        if (wrapperRef.current)   wrapperRef.current.style.opacity = "0.4";
        if (rollCounterRef.current)  rollCounterRef.current.textContent  = "0s";
        if (rollProgressRef.current) rollProgressRef.current.style.width = "0%";

        // Stop rolling interval immediately
        if (rollingIntervalRef.current) {
          clearInterval(rollingIntervalRef.current);
          rollingIntervalRef.current = null;
        }
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  // ── rolling token UI + auto-rotate (with 5 s prefetch) ───────────────────
  const rotateRef = useRef(rotate);
  rotateRef.current = rotate;

  useEffect(() => {
    // Don't even start rolling if already expired
    if (isExpiredRef.current) return;

    const updateRollingUI = () => {
      if (isExpiredRef.current) {
        if (rollingIntervalRef.current) {
          clearInterval(rollingIntervalRef.current);
          rollingIntervalRef.current = null;
        }
        return;
      }
      const now         = Date.now();
      const remainingMs = Math.max(0, nextRotationTimeRef.current - now);
      const remainingSec = Math.ceil(remainingMs / 1000);
      if (rollCounterRef.current)  rollCounterRef.current.textContent  = `${remainingSec}s`;
      if (rollProgressRef.current) {
        const percent = (remainingMs / ROLL_INTERVAL_MS) * 100;
        rollProgressRef.current.style.width = `${Math.max(0, percent)}%`;
      }
      // Prefetch: start rotating 5 s before the scheduled time so the new
      // QR is ready exactly when the countdown hits zero.
      if (remainingMs <= PREFETCH_MS && !rotatingRef.current) rotateRef.current();
    };

    updateRollingUI();
    rollingIntervalRef.current = setInterval(updateRollingUI, 1000);
    return () => {
      if (rollingIntervalRef.current) clearInterval(rollingIntervalRef.current);
    };
  }, []);

  // NOTE: We intentionally do NOT reset nextRotationTimeRef when initial prop changes.
  // React Query's refetchInterval will push new initial props but the countdown
  // must keep running uninterrupted — only rotate() advances it.

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:shadow-2xl">
      {/* Status ribbon (expired) */}
      {isExpired && (
        <div className="absolute top-0 left-0 right-0 bg-red-600/80 text-white text-xs font-semibold py-1 text-center z-20">
          SESIJA JE ISTEKLA
        </div>
      )}

      <div className={`p-5 space-y-4 ${!isExpired ? "" : "mt-4"}`}>
        {/* Header: Session info + timer */}
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold text-gray-900">
              Termin #{current.sessionNumber}
            </h3>
            <p className="text-xs text-gray-400 font-mono">
              Session UID: {current.sessionId}
            </p>
          </div>
          <div className="text-right bg-amber-100 rounded-lg px-3 py-1.5 shadow-sm">
            <p ref={headerTimerRef} className="text-2xl font-bold font-mono text-emerald-600" />
            <p className="text-xs text-primary-500 -mt-0.5">{current.sessionType ?? "Sesija"}</p>
          </div>
        </div>

        {/* QR Code container */}
        <div ref={wrapperRef} className="relative flex justify-center">
          {rotating && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/90 rounded-2xl z-10 backdrop-blur-sm">
              <span className="w-10 h-10 rounded-full border-3 border-primary-600 border-t-transparent animate-spin" />
            </div>
          )}
          <div className="relative p-2 bg-white rounded-2xl shadow-md">
            <img
              src={current.qrDataUrl}
              alt="QR kod"
              className={`w-56 h-56 sm:w-64 sm:h-64 mx-auto transition-opacity rounded-xl duration-300 ${rotating ? "opacity-30" : "opacity-100"}`}
            />
          </div>
        </div>

        {/* Expiry progress bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[12px] text-gray-600">
            <span className="flex items-center gap-1"><Clock size={16} /> QR kod važi još: </span>
            <span ref={timerDisplayRef} className="font-mono font-semibold" />
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div
              ref={progressBarRef}
              className="h-2 rounded-full transition-all duration-1000"
              style={{ width: "100%", backgroundColor: "var(--color-primary-700)" }}
            />
          </div>
        </div>

        {/* Rolling token strip */}
        <div className="bg-primary-100 border border-primary-200 rounded-xl p-2.5">
          <div className="flex items-center gap-3">
            <Info size={14} className="text-primary-700 shrink-0" />
            <span className="text-xs font-medium text-primary-800 flex-1">
              QR kod se rotira novim za{" "}
              <span ref={rollCounterRef} className="font-mono font-bold text-primary-900">15s</span>
            </span>
            <div className="w-24 h-1.5 bg-primary-200 rounded-full overflow-hidden">
              <div
                ref={rollProgressRef}
                className="h-full rounded-full bg-primary-500 transition-all duration-1000"
                style={{ width: "100%" }}
              />
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-row gap-3 pt-2">
          <button
            onClick={handleInvalidate}
            disabled={invalidating || isExpired}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all
               border border-red-300 text-red-600 bg-white hover:bg-red-50 hover:border-red-400
               disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {invalidating ? (
              <span className="w-4 h-4 rounded-full border-2 border-red-600 border-t-transparent animate-spin" />
            ) : (
              <Ban size={16} />
            )}
            <span>Poništavanje QR koda</span>
          </button>
          <button
            onClick={rotate}
            disabled={rotating || isExpired}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all
               border border-gray-300 text-gray-700 bg-gray-50 hover:bg-gray-100 hover:border-gray-400
               disabled:opacity-40 disabled:cursor-not-allowed"
            title="Ručno osvježi QR kod"
          >
            {rotating ? (
              <span className="w-4 h-4 rounded-full border-2 border-gray-600 border-t-transparent animate-spin" />
            ) : (
              <ArrowRight size={16} />
            )}
            <span>Rotiranje QR koda</span>
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
            <Shield size={14} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
});