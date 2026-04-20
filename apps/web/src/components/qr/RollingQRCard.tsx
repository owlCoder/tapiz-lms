// Rolling QR card — refreshes the token every 15 seconds while the session is
// active, so students cannot reuse a screenshot from a classmate.
import { memo, useRef, useEffect, useState, useCallback } from "react";
import { sessionService } from "../../services/sessionService";
import type { QRGenerateResponse } from "../../models/qr/QRGenerateResponse";
import type { SessionType } from "../../models/sessions/Session";
import { Refresh } from "../icons";

const ROLL_INTERVAL_MS = 15_000;

interface Props {
  initial: QRGenerateResponse & { expiresAt: string };
  subjectId: number;
  sessionType: SessionType;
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
  const [isExpired, setIsExpired] = useState(false);

  // DOM refs for countdown displays
  const timerDisplayRef = useRef<HTMLParagraphElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const rollCounterRef = useRef<HTMLSpanElement>(null);
  const rollProgressRef = useRef<HTMLDivElement>(null);

  // Persistent rolling timer – does NOT reset when `current` changes
  const rollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextRotationTimeRef = useRef<number>(Date.now() + ROLL_INTERVAL_MS);

  // ── rotate token ────────────────────────────────────────────────────────────
  const rotate = useCallback(async () => {
    if (isExpired) return;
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
      // After successful rotation, set the next rotation time
      nextRotationTimeRef.current = Date.now() + ROLL_INTERVAL_MS;
    } catch {
      setError("Greška pri rotaciji QR koda – pokušajte ručno.");
    } finally {
      setRotating(false);
    }
  }, [subjectId, current.sessionNumber, sessionType, onRotated, isExpired]);

  // ── session expiry countdown (main timer) ───────────────────────────────────
  useEffect(() => {
    const expiryTime = new Date(current.expiresAt).getTime();
    const totalSeconds = current.expiresInSeconds;

    const tick = () => {
      const remaining = Math.max(0, Math.floor((expiryTime - Date.now()) / 1000));
      const expired = remaining <= 0;
      setIsExpired(expired);

      if (timerDisplayRef.current) {
        timerDisplayRef.current.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
        timerDisplayRef.current.className = `text-2xl font-bold font-mono ${remaining <= 60 ? "text-amber-600" : "text-emerald-600"}`;
      }
      if (progressBarRef.current) {
        const percent = totalSeconds > 0 ? (remaining / totalSeconds) * 100 : 0;
        progressBarRef.current.style.width = `${percent}%`;
        progressBarRef.current.style.backgroundColor = remaining <= 60 ? "#f59e0b" : "var(--color-primary-700)";
      }
      if (expired) {
        if (wrapperRef.current) wrapperRef.current.style.opacity = "0.4";
        // Stop the rolling timer when session expires
        if (rollingIntervalRef.current) clearInterval(rollingIntervalRef.current);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [current.expiresAt, current.expiresInSeconds]);

  // ── persistent rolling countdown (does NOT reset on QR update) ──────────────
  useEffect(() => {
    if (isExpired) return;

    // Function to update rolling UI based on fixed nextRotationTime
    const updateRollingUI = () => {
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

      // If time is up, rotate (but avoid overlapping rotations)
      if (remainingMs <= 0 && !rotating) {
        rotate();
      }
    };

    // Initial update
    updateRollingUI();

    // Set up interval that ticks every second
    rollingIntervalRef.current = setInterval(updateRollingUI, 1000);

    return () => {
      if (rollingIntervalRef.current) clearInterval(rollingIntervalRef.current);
    };
  }, [isExpired, rotate, rotating]); // No dependency on `current` – timer never resets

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